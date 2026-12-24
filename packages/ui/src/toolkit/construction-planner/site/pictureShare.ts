/** A simple sheet of titled lines, sent as one picture. The report and the slips all use it. */
export interface PictureSheet {
  title: string;
  sub: string;
  /** Title and text. A line break in the text starts a new line in the picture. */
  rows: readonly (readonly [string, string])[];
  photos: readonly string[];
}

const WIDTH = 960;
const EDGE = 44;
const PHOTO = { w: 424, h: 318 };

/** Splits on spaces so that no word is lost. A word wider than the line stays whole. */
export function wrapWords(
  text: string,
  width: number,
  measure: (text: string) => number,
): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

function loadPhoto(base64: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = `data:image/jpeg;base64,${base64}`;
  });
}

interface Row {
  text: string;
  font: string;
  color: string;
  y: number;
}

function layoutRows(ctx: CanvasRenderingContext2D, sheet: PictureSheet) {
  const rows: Row[] = [];
  let y = 74;
  const add = (text: string, font: string, color: string, step: number) => {
    ctx.font = font;
    for (const part of text.split('\n'))
      for (const line of wrapWords(part, WIDTH - EDGE * 2, (t) => ctx.measureText(t).width)) {
        rows.push({ text: line, font, color, y });
        y += step;
      }
  };
  add(sheet.title, 'bold 34px sans-serif', '#0b1736', 44);
  add(sheet.sub, '22px sans-serif', '#475569', 44);
  for (const [name, value] of sheet.rows) {
    add(name, 'bold 20px sans-serif', '#1454c0', 32);
    add(value, '24px sans-serif', '#0b1736', 34);
    y += 14;
  }
  return { rows, bottom: y };
}

function drawPhotos(ctx: CanvasRenderingContext2D, images: HTMLImageElement[], top: number) {
  images.forEach((image, i) => {
    const scale = Math.min(PHOTO.w / image.width, PHOTO.h / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    const x = EDGE + (i % 2) * (PHOTO.w + 24) + (PHOTO.w - w) / 2;
    ctx.drawImage(image, x, top + Math.floor(i / 2) * (PHOTO.h + 20) + (PHOTO.h - h) / 2, w, h);
  });
}

async function sheetJpeg(sheet: PictureSheet): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const images = (await Promise.all(sheet.photos.map(loadPhoto))).filter((image) => image !== null);
  const { rows, bottom } = layoutRows(ctx, sheet);
  canvas.width = WIDTH;
  canvas.height = bottom + Math.ceil(images.length / 2) * (PHOTO.h + 20) + 24;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1665f5';
  ctx.fillRect(0, 0, canvas.width, 16);
  for (const row of rows) {
    ctx.font = row.font;
    ctx.fillStyle = row.color;
    ctx.fillText(row.text, EDGE, row.y);
  }
  drawPhotos(ctx, images, bottom);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
}

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function sheetText(sheet: PictureSheet): string {
  const rows = sheet.rows.map(([title, value]) =>
    value.includes('\n') ? `${title}:\n${value}` : `${title}: ${value}`,
  );
  return [sheet.title, sheet.sub, '', ...rows].join('\n');
}

export type ShareResult = 'shared' | 'cancelled' | 'downloaded' | 'failed';

/** The phone's own share sheet with picture and text, otherwise a download. */
export async function sharePicture(sheet: PictureSheet, fileName: string): Promise<ShareResult> {
  try {
    const blob = await sheetJpeg(sheet);
    if (!blob) return 'failed';
    const file = new File([blob], fileName, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ title: sheet.title, text: sheetText(sheet), files: [file] });
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      }
    }
    download(file);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
