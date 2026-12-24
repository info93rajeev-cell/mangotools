/**
 * The model always looks at 512 × 512 pixels. When the subject fills only a part of the photo,
 * most of those pixels are spent on background and the edges come out coarse. So the photo is cut
 * down to the subject and the model looks again: same model, more detail on what matters.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Room around the subject, so that a hair or handle the first look missed can still be found. */
const MARGIN = 0.08;
/** A crop larger than this share of the photo brings no visible gain for the extra wait. */
const MAX_SHARE = 0.72;
/** A larger lost patch means that the closer look dropped an object, such as one pot of a group. */
const MAX_LOST = 0.01;
const SCAN_SIZE = 256;
const SEEN = 24;

/** The part of the photo to look at again, or null when it would not help. */
export function subjectBox(
  alpha: ArrayLike<number>,
  scanW: number,
  scanH: number,
  w: number,
  h: number,
): Box | null {
  let [x0, y0, x1, y1] = [scanW, scanH, -1, -1];
  for (let i = 0; i < scanW * scanH; i++) {
    if ((alpha[i] ?? 0) < SEEN) continue;
    const x = i % scanW;
    const y = (i - x) / scanW;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  if (x1 < 0) return null;
  const bw = ((x1 - x0 + 1) / scanW) * w;
  const bh = ((y1 - y0 + 1) / scanH) * h;
  const room = Math.max(bw, bh) * MARGIN;
  const left = Math.max(0, Math.floor((x0 / scanW) * w - room));
  const top = Math.max(0, Math.floor((y0 / scanH) * h - room));
  const right = Math.min(w, Math.ceil(((x1 + 1) / scanW) * w + room));
  const bottom = Math.min(h, Math.ceil(((y1 + 1) / scanH) * h + room));
  const box = { x: left, y: top, w: right - left, h: bottom - top };
  if (box.w < 32 || box.h < 32) return null;
  return (box.w * box.h) / (w * h) > MAX_SHARE ? null : box;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: w <= SCAN_SIZE });
  if (!ctx) throw new Error('canvas unavailable');
  return [c, ctx];
}

const toPng = (c: HTMLCanvasElement) =>
  new Promise<Blob>((done, fail) =>
    c.toBlob((b) => (b ? done(b) : fail(new Error('encode failed'))), 'image/png'),
  );

interface Scan {
  alpha: Uint8Array;
  w: number;
  h: number;
  /** Photo pixels covered by the subject. */
  area: number;
}

function scan(cutout: ImageBitmap): Scan {
  const k = Math.min(1, SCAN_SIZE / Math.max(cutout.width, cutout.height));
  const w = Math.max(1, Math.round(cutout.width * k));
  const h = Math.max(1, Math.round(cutout.height * k));
  const [, ctx] = canvas(w, h);
  ctx.drawImage(cutout, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const alpha = new Uint8Array(w * h);
  let sum = 0;
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = data[i * 4 + 3] ?? 0;
    sum += (alpha[i] ?? 0) / 255;
  }
  return { alpha, w, h, area: (sum / (w * h)) * cutout.width * cutout.height };
}

/** Share of the first look's sure subject that the second look threw away in one piece or more. */
export function lostShare(
  first: ArrayLike<number>,
  second: ArrayLike<number>,
  w: number,
  h: number,
): number {
  const lost = (x: number, y: number) =>
    (first[y * w + x] ?? 0) > 200 && (second[y * w + x] ?? 0) < 60;
  let sure = 0;
  let gone = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if ((first[y * w + x] ?? 0) > 200) sure++;
      // A thin line of difference is a better edge. Only a patch is a lost part.
      if (lost(x, y) && lost(x - 1, y) && lost(x + 1, y) && lost(x, y - 1) && lost(x, y + 1))
        gone++;
    }
  }
  return sure ? gone / sure : 0;
}

/**
 * Both looks must be about the same subject. Without the scene around it the model can settle on
 * another object, and then the first answer is the better one.
 */
export function sameSubject(first: number, second: number): boolean {
  return second > first * 0.75 && second < first * 1.3;
}

/** The cutout made from a closer look, at the size of the photo, or null to keep the first one. */
export async function closerCutout(
  photo: Blob,
  firstCutout: Blob,
  cut: (part: Blob) => Promise<Blob>,
): Promise<Blob | null> {
  const first = await createImageBitmap(firstCutout);
  const { width, height } = first;
  const seen = scan(first);
  first.close();
  const box = subjectBox(seen.alpha, seen.w, seen.h, width, height);
  if (!box) return null;
  const [part, partCtx] = canvas(box.w, box.h);
  const whole = await createImageBitmap(photo);
  partCtx.drawImage(whole, -box.x, -box.y);
  whole.close();
  const second = await createImageBitmap(await cut(await toPng(part)));
  const area = scan(second).area;
  const [out, ctx] = canvas(width, height);
  ctx.drawImage(second, box.x, box.y);
  second.close();
  const placed = await createImageBitmap(out);
  const lost = lostShare(seen.alpha, scan(placed).alpha, seen.w, seen.h);
  placed.close();
  return sameSubject(seen.area, area) && lost < MAX_LOST ? toPng(out) : null;
}
