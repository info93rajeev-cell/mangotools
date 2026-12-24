/** Small typed-array image planes and the filters the edge refinement is built from. */

export interface Plane {
  w: number;
  h: number;
  data: Float32Array;
}

/** Mean filter with a (2r+1)² window, clipped at the borders. O(w·h) for any radius. */
export function boxMean(src: Plane, r: number): Plane {
  const { w, h, data } = src;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) runningMean(data, tmp, y * w, 1, w, r);
  for (let x = 0; x < w; x++) runningMean(tmp, out, x, w, h, r);
  return { w, h, data: out };
}

function runningMean(
  src: Float32Array,
  dst: Float32Array,
  start: number,
  step: number,
  n: number,
  r: number,
): void {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < Math.min(r, n); i++) {
    sum += src[start + i * step] ?? 0;
    count++;
  }
  for (let i = 0; i < n; i++) {
    const add = i + r;
    const drop = i - r - 1;
    if (add < n) {
      sum += src[start + add * step] ?? 0;
      count++;
    }
    if (drop >= 0) {
      sum -= src[start + drop * step] ?? 0;
      count--;
    }
    dst[start + i * step] = sum / count;
  }
}

/** Running max (or min) along one row or column, window ±r, clamped at the ends. */
function extremeLine(
  src: Float32Array,
  dst: Float32Array,
  start: number,
  step: number,
  n: number,
  r: number,
  pick: (a: number, b: number) => number,
): void {
  for (let i = 0; i < n; i++) {
    let v = src[start + i * step] ?? 0;
    const lo = Math.max(0, i - r);
    const hi = Math.min(n - 1, i + r);
    for (let j = lo; j <= hi; j++) v = pick(v, src[start + j * step] ?? 0);
    dst[start + i * step] = v;
  }
}

function extremeFilter(p: Plane, r: number, pick: (a: number, b: number) => number): Float32Array {
  const tmp = new Float32Array(p.w * p.h);
  const out = new Float32Array(p.w * p.h);
  for (let y = 0; y < p.h; y++) extremeLine(p.data, tmp, y * p.w, 1, p.w, r, pick);
  for (let x = 0; x < p.w; x++) extremeLine(tmp, out, x, p.w, p.h, r, pick);
  return out;
}

/** Local max − min of a plane over a (2r+1)² window: high only where the mask changes fast. */
export function localRange(src: Plane, r: number): Plane {
  const max = extremeFilter(src, r, Math.max);
  const min = extremeFilter(src, r, Math.min);
  return { w: src.w, h: src.h, data: max.map((v, i) => v - (min[i] ?? 0)) };
}

/**
 * What a morphological opening takes away: spokes, whiskers, straps, stems. High only on parts
 * narrower than the window, zero inside the body and along its edge.
 */
export function thinParts(src: Plane, r: number): Plane {
  const { w, h } = src;
  const eroded: Plane = { w, h, data: extremeFilter(src, r, Math.min) };
  const opened = extremeFilter(eroded, r, Math.max);
  return { w, h, data: src.data.map((v, i) => v - (opened[i] ?? 0)) };
}

export const mul = (a: Plane, b: Plane): Plane => ({
  w: a.w,
  h: a.h,
  data: a.data.map((v, i) => v * (b.data[i] ?? 0)),
});

/** Integer-factor area downsample of one RGBA channel (or the alpha) to a Plane in 0..1. */
export function downsample(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  k: number,
  ch: number,
): Plane {
  const lw = Math.max(1, Math.floor(w / k));
  const lh = Math.max(1, Math.floor(h / k));
  const out = new Float32Array(lw * lh);
  for (let y = 0; y < lh; y++) {
    for (let x = 0; x < lw; x++) {
      let sum = 0;
      for (let dy = 0; dy < k; dy++) {
        const row = ((y * k + dy) * w + x * k) * 4 + ch;
        for (let dx = 0; dx < k; dx++) sum += rgba[row + dx * 4] ?? 0;
      }
      out[y * lw + x] = sum / (k * k * 255);
    }
  }
  return { w: lw, h: lh, data: out };
}

/** Bilinear sample of a low-res plane at full-res pixel (x, y) for downscale factor k. */
export function sampleAt(p: Plane, x: number, y: number, k: number): number {
  const fx = Math.min(p.w - 1, Math.max(0, (x + 0.5) / k - 0.5));
  const fy = Math.min(p.h - 1, Math.max(0, (y + 0.5) / k - 0.5));
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(p.w - 1, x0 + 1);
  const y1 = Math.min(p.h - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const d = p.data;
  const top = (d[y0 * p.w + x0] ?? 0) * (1 - tx) + (d[y0 * p.w + x1] ?? 0) * tx;
  const bot = (d[y1 * p.w + x0] ?? 0) * (1 - tx) + (d[y1 * p.w + x1] ?? 0) * tx;
  return top * (1 - ty) + bot * ty;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp01((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};
