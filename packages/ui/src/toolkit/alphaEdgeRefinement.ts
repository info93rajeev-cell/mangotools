/**
 * Edge refinement for the on-device AI mask (no AI here — classic image matting).
 *
 * The model predicts a 512 × 512 mask that is stretched to the photo's full size, so edges are
 * soft and pick up background colour. Two published, deterministic steps fix that:
 *   1. Fast guided filter (He, Sun & Tang 2010; He & Sun 2015): the coarse alpha is refitted to
 *      the full-resolution photo's own edges, but only in the uncertain band around the subject.
 *   2. Blur-fusion foreground colour estimation (Forte & Pitié 2021): edge pixels get the
 *      subject's colour with the *local* background removed, so busy backgrounds do not tint
 *      feathers, hair or leaves.
 * Pure typed-array code (no DOM), so it is unit-testable and runs at any size: heavy work runs on
 * a downscaled copy (≤ LOW_RES_PIXELS) and the result is applied at full resolution.
 */

import {
  boxMean,
  clamp01,
  downsample,
  localRange,
  mul,
  type Plane,
  sampleAt,
  smooth,
  thinParts,
} from './planeMath.ts';

const LOW_RES_PIXELS = 1_600_000;
const EPS = 1e-4;
/** Background swing, as a share of the subject-to-background difference: below / above. */
const TRUST_FULL = 0.18;
const TRUST_NONE = 0.4;

/** Solve (Σ + εI) a = c for one pixel, Σ symmetric 3×3 given as [xx, xy, xz, yy, yz, zz]. */
function solve3(s: number[], c: [number, number, number]): [number, number, number] {
  const [xx, xy, xz, yy, yz, zz] = s as [number, number, number, number, number, number];
  const A = xx + EPS;
  const D = yy + EPS;
  const F = zz + EPS;
  const i00 = D * F - yz * yz;
  const i01 = xz * yz - xy * F;
  const i02 = xy * yz - xz * D;
  const i11 = A * F - xz * xz;
  const i12 = xy * xz - A * yz;
  const i22 = A * D - xy * xy;
  const det = A * i00 + xy * i01 + xz * i02 || 1e-12;
  return [
    (i00 * c[0] + i01 * c[1] + i02 * c[2]) / det,
    (i01 * c[0] + i11 * c[1] + i12 * c[2]) / det,
    (i02 * c[0] + i12 * c[1] + i22 * c[2]) / det,
  ];
}

/** Colour guided filter: returns smoothed coefficients [a_r, a_g, a_b, b] so q = a·I + b. */
export function guidedCoefficients(I: [Plane, Plane, Plane], p: Plane, r: number): Plane[] {
  const mI = I.map((c) => boxMean(c, r)) as [Plane, Plane, Plane];
  const mP = boxMean(p, r);
  const cov = I.map((c, k) =>
    boxMean(mul(c, p), r).data.map((v, i) => v - (mI[k]?.data[i] ?? 0) * (mP.data[i] ?? 0)),
  );
  const pairs = [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
    [1, 2],
    [2, 2],
  ] as const;
  const sig = pairs.map(([u, v]) =>
    boxMean(mul(I[u], I[v]), r).data.map((x, i) => x - (mI[u].data[i] ?? 0) * (mI[v].data[i] ?? 0)),
  );
  const n = p.data.length;
  const a = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const s = sig.map((m) => m[i] ?? 0);
    const c: [number, number, number] = [cov[0]?.[i] ?? 0, cov[1]?.[i] ?? 0, cov[2]?.[i] ?? 0];
    const [x, y, z] = solve3(s, c);
    a[0][i] = x;
    a[1][i] = y;
    a[2][i] = z;
    b[i] =
      (mP.data[i] ?? 0) -
      x * (mI[0].data[i] ?? 0) -
      y * (mI[1].data[i] ?? 0) -
      z * (mI[2].data[i] ?? 0);
  }
  const { w, h } = p;
  return [...a.map((d) => boxMean({ w, h, data: d }, r)), boxMean({ w, h, data: b }, r)];
}

/** q = a·I + b with the low-res guided-filter coefficients sampled at (x, y). */
function guidedAlpha(
  coef: Plane[],
  rgba: Uint8ClampedArray,
  o: number,
  x: number,
  y: number,
  k: number,
): number {
  const [c0, c1, c2, cb] = coef as [Plane, Plane, Plane, Plane];
  return clamp01(
    sampleAt(c0, x, y, k) * ((rgba[o] ?? 0) / 255) +
      sampleAt(c1, x, y, k) * ((rgba[o + 1] ?? 0) / 255) +
      sampleAt(c2, x, y, k) * ((rgba[o + 2] ?? 0) / 255) +
      sampleAt(cb, x, y, k),
  );
}

/**
 * Colour-line lift: project the pixel onto the line from the local background colour B to the
 * local subject colour F, trusted only where F and B clearly differ (0 otherwise). Used only to
 * *raise* alpha (thin strands the model saw faintly), never to lower it.
 */
function colourLift(rgba: Uint8ClampedArray, o: number, local: (ch: number) => [number, number]) {
  let dot = 0;
  let len = 0;
  for (let ch = 0; ch < 3; ch++) {
    const [F, B] = local(ch);
    const d = F - B;
    dot += ((rgba[o + ch] ?? 0) / 255 - B) * d;
    len += d * d;
  }
  return smooth(0.15, 0.35, Math.sqrt(len)) * clamp01(dot / (len || 1));
}

/**
 * Guided refinement (which may also lower alpha) only where the model's mask changes fast — a
 * real edge (`range` = local max − min). Wide regions the model was unsure about keep its value.
 */
function pixelAlpha(raw: number, range: number, sup: number, guided: () => number): number {
  const edge = smooth(0.2, 0.45, range);
  if (edge <= 0) return raw;
  return edge * boundBySupport(guided(), sup) + (1 - edge) * raw;
}

/** Keep the refined alpha inside the model's own support: no new subject in sure background. */
function boundBySupport(q: number, sup: number): number {
  // A mild contrast curve settles the filter's residual ramp; mid values (fine hair) stay soft.
  const crisp = smooth(0.1, 0.9, q);
  return Math.max(crisp * smooth(0, 0.08, sup), smooth(0.92, 1, sup));
}

/** Local foreground / background colour per channel: box(I·α)/box(α), box(I·(1−α))/box(1−α). */
function colourEstimates(I: Plane[], alpha: Plane, r: number) {
  const inv: Plane = { ...alpha, data: alpha.data.map((v) => 1 - v) };
  const ma = boxMean(alpha, r).data;
  const mb = boxMean(inv, r).data;
  const ratio = (num: Float32Array, den: Float32Array, fb: Float32Array) =>
    num.map((v, i) => ((den[i] ?? 0) > 1e-4 ? v / (den[i] ?? 1) : (fb[i] ?? 0)));
  const fg = I.map((c) => ({ ...c, data: ratio(boxMean(mul(c, alpha), r).data, ma, c.data) }));
  const bg = I.map((c) => ({ ...c, data: ratio(boxMean(mul(c, inv), r).data, mb, c.data) }));
  return { fg, bg };
}

/**
 * Whether colour can tell subject from background: 1 where the background keeps to its own colour,
 * 0 where it swings towards the subject's. Only the swing along the line between the two colours
 * counts: green and blue stripes behind something red do no harm, the dark slots of a blue crate
 * behind dark hair do, and would otherwise be taken for hair.
 */
function colourTrust(I: Plane[], fg: Plane[], bg: Plane[], alpha: Plane, r: number): Plane {
  // Sure background only. A strand the model saw faintly is subject, not a swing of the background.
  const sure: Plane = { ...alpha, data: alpha.data.map((v) => (v < 0.02 ? 1 : 0)) };
  const weight = boxMean(sure, r).data;
  const mean = I.map((c) =>
    boxMean(mul(c, sure), r).data.map((v, i) => v / Math.max(1e-4, weight[i] ?? 0)),
  );
  const swing = new Float32Array(alpha.data.length);
  const length = new Float32Array(alpha.data.length);
  const towards = I.map((_, c) => fg[c]?.data.map((v, i) => v - (bg[c]?.data[i] ?? 0)));
  I.forEach((u, a) => {
    I.forEach((v, b) => {
      const products = boxMean(mul(mul(u, v), sure), r).data;
      for (let i = 0; i < swing.length; i++) {
        const w = Math.max(1e-4, weight[i] ?? 0);
        const covariance = (products[i] ?? 0) / w - (mean[a]?.[i] ?? 0) * (mean[b]?.[i] ?? 0);
        const along = (towards[a]?.[i] ?? 0) * (towards[b]?.[i] ?? 0);
        swing[i] = (swing[i] ?? 0) + along * covariance;
        if (a === b) length[i] = (length[i] ?? 0) + along;
      }
    });
  });
  // Standard deviation along the line, as a share of the distance between the two colours.
  const share = swing.map((v, i) => Math.sqrt(Math.max(0, v)) / Math.max(1e-4, length[i] ?? 0));
  return { ...alpha, data: share.map((v) => 1 - smooth(TRUST_FULL, TRUST_NONE, v)) };
}

/** Low-res analysis: guided-filter coefficients, the uncertain band and local colours. */
function analyse(rgba: Uint8ClampedArray, alpha: Uint8ClampedArray, w: number, h: number) {
  const k = Math.max(1, Math.ceil(Math.sqrt((w * h) / LOW_RES_PIXELS)));
  const I = [0, 1, 2].map((ch) => downsample(rgba, w, h, k, ch)) as [Plane, Plane, Plane];
  const a = downsample(alpha, w, h, k, 3);
  // The model mask is 512 px wide, so its soft edge spans ~2–3 mask pixels = (w / 512) · 2–3 photo
  // pixels. The window must cover that band on both sides.
  const r = Math.max(4, Math.ceil((3 * Math.max(1, w / 512)) / k));
  const coef = guidedCoefficients(I, a, r);
  // Refine only where the model's mask actually changes fast (a real edge). Wide regions the model
  // was unsure about keep the model's own value: that is its judgement, not an edge to snap.
  const band = localRange(a, r);
  // Where the model is sure (nearby mask all 0 or all 1) the refinement may not add or remove.
  const support = boxMean(a, Math.max(2, Math.round(r / 2)));
  const thin = thinParts(a, Math.max(2, Math.ceil((3 * Math.max(1, w / 512)) / k)));
  const { fg, bg } = colourEstimates(I, a, r * 2);
  const trust = colourTrust(I, fg, bg, a, r * 2);
  return { k, coef, band, support, thin, fg, bg, trust };
}

interface Analysis {
  k: number;
  coef: Plane[];
  band: Plane;
  support: Plane;
  thin: Plane;
  trust: Plane;
  fg: Plane[];
  bg: Plane[];
}

/** Final alpha for one full-resolution pixel. */
function refinePixel(
  an: Analysis,
  rgba: Uint8ClampedArray,
  raw: number,
  o: number,
  x: number,
  y: number,
  local: (ch: number) => [number, number],
): number {
  const { k } = an;
  const sup = sampleAt(an.support, x, y, k);
  const guided = pixelAlpha(raw, sampleAt(an.band, x, y, k), sup, () =>
    guidedAlpha(an.coef, rgba, o, x, y, k),
  );
  const trust = sampleAt(an.trust, x, y, k);
  // Colour may only take away here, never add, once the background is as varied as the subject.
  const a = guided > raw ? raw + (guided - raw) * trust : guided;
  if (raw <= 0.004 || raw >= 0.996) return a;
  const lift = smooth(0.1, 0.9, colourLift(rgba, o, local)) * smooth(0, 0.08, sup) * trust;
  // The guided filter averages thin parts into the background around them. The model saw them, so
  // its own value is the least they keep.
  const kept = raw * smooth(0.05, 0.2, sampleAt(an.thin, x, y, k));
  return Math.max(a, lift, kept);
}

/**
 * Refine the cutout: `rgba` is the original photo, `alpha` an RGBA buffer whose alpha channel is
 * the model's (upscaled) mask. Returns a new RGBA cutout at the same size.
 */
export function refineCutoutEdges(
  rgba: Uint8ClampedArray,
  alpha: Uint8ClampedArray,
  w: number,
  h: number,
): Uint8ClampedArray {
  const an: Analysis = analyse(rgba, alpha, w, h);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const local = (ch: number): [number, number] => [
        sampleAt(an.fg[ch] as Plane, x, y, an.k),
        sampleAt(an.bg[ch] as Plane, x, y, an.k),
      ];
      const a = refinePixel(an, rgba, (alpha[o + 3] ?? 0) / 255, o, x, y, local);
      writePixel(out, rgba, o, a, local);
    }
  }
  return out;
}

function writePixel(
  out: Uint8ClampedArray,
  rgba: Uint8ClampedArray,
  o: number,
  a: number,
  local: (ch: number) => [number, number],
): void {
  // Clear pixels get their colour too: the smoothing after this step may give them a little opacity,
  // and an empty (black) pixel would then show as a dark dot along the edge.
  out[o + 3] = Math.round(a * 255);
  for (let ch = 0; ch < 3; ch++) {
    const I = (rgba[o + ch] ?? 0) / 255;
    if (a >= 0.996) {
      out[o + ch] = rgba[o + ch] ?? 0;
      continue;
    }
    const [F, B] = local(ch);
    out[o + ch] = Math.round(clamp01(F + a * (I - a * F - (1 - a) * B)) * 255);
  }
}
