import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { label } from './dxf/strings.ts';

export async function checkedDrawing(file: File | null): Promise<File> {
  if (!file) throw new Error(t.fileRequired);
  if (file.size === 0 || file.size > 15 * 1024 * 1024) throw new Error(t.fileTooLarge);
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const ascii = String.fromCharCode(...bytes);
  let type = '';
  if (/^(AC10\d\d|AutoCAD Bin)/.test(ascii) || /\.dwg$/i.test(file.name))
    throw Error(`${label('ascii', 'hi')} ${label('ascii', 'en')}`);
  if (/\.dxf$/i.test(file.name)) return asciiDrawing(file);
  if (ascii.startsWith('%PDF-')) type = 'application/pdf';
  else if (bytes[0] === 137 && ascii.slice(1, 4) === 'PNG') type = 'image/png';
  else if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) type = 'image/jpeg';
  else if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') type = 'image/webp';
  if (!type) throw new Error(t.invalidDrawing);
  return new File([file], file.name, { type, lastModified: file.lastModified });
}

async function asciiDrawing(file: File) {
  if (file.size > 8 * 1024 * 1024) throw Error(`${label('limit', 'hi')} ${label('limit', 'en')}`);
  const text = await file.text();
  if (
    text.includes('\0') ||
    !/(?:^|\n)\s*0\s*\r?\n\s*SECTION\s*\r?\n/i.test(text) ||
    !/(?:^|\n)\s*0\s*\r?\n\s*EOF\s*$/i.test(text)
  )
    throw Error(`${label('ascii', 'hi')} ${label('ascii', 'en')}`);
  return new File([file], file.name, { type: 'application/dxf', lastModified: file.lastModified });
}
