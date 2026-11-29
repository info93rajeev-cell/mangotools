import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';

export async function checkedDrawing(file: File | null): Promise<File> {
  if (!file) throw new Error(t.fileRequired);
  if (file.size === 0 || file.size > 15 * 1024 * 1024) throw new Error(t.fileTooLarge);
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const ascii = String.fromCharCode(...bytes);
  let type = '';
  if (ascii.startsWith('%PDF-')) type = 'application/pdf';
  else if (bytes[0] === 137 && ascii.slice(1, 4) === 'PNG') type = 'image/png';
  else if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) type = 'image/jpeg';
  else if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') type = 'image/webp';
  if (!type) throw new Error(t.invalidDrawing);
  return new File([file], file.name, { type, lastModified: file.lastModified });
}
