import { checkedDrawing } from './drawingFiles.ts';
import type { SheetMetadata } from './types.ts';

export interface DrawingUploadRow {
  sheet: SheetMetadata;
  file: File | null;
}
export function emptyDrawingRow(existing?: SheetMetadata): DrawingUploadRow {
  return {
    file: null,
    sheet: existing ?? {
      id: crypto.randomUUID(),
      name: '',
      sheetNumber: '',
      category: 'unsorted',
      revision: '',
      uploadedAt: '',
      status: 'Draft',
    },
  };
}
export async function selectedDrawingRows(
  files: File[],
  first: DrawingUploadRow,
): Promise<DrawingUploadRow[]> {
  const checked = await Promise.all(files.map((file) => checkedDrawing(file)));
  return checked.map((file, index) => {
    const previous = index === 0 ? first.sheet : emptyDrawingRow().sheet;
    const title = file.name.replace(/\.[^.]+$/, '');
    const number = /^([AS]-[\w.]+)/i.exec(title)?.[1] ?? title.slice(0, 24);
    return {
      file,
      sheet: {
        ...previous,
        name: previous.name || title,
        sheetNumber: previous.sheetNumber || number,
      },
    };
  });
}
