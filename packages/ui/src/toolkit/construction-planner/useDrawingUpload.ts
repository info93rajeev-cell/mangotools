import { useRef, useState } from 'preact/hooks';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import type { DrawingEntry } from './drawingBatch.ts';
import { emptyDrawingRow, selectedDrawingRows } from './drawingUploadRows.ts';
import type { SheetMetadata } from './types.ts';

export function useDrawingUpload(
  onAdd: (entries: DrawingEntry[]) => Promise<void>,
  onClose: () => void,
  existing?: SheetMetadata,
) {
  const [rows, setRows] = useState(() => [emptyDrawingRow(existing)]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selection = useRef(0);
  const selectFiles = async (files: File[]) => {
    const token = ++selection.current;
    setBusy(true);
    setError('');
    setRows((current) => current.map((row) => ({ ...row, file: null })));
    try {
      const next = await selectedDrawingRows(files, rows[0]);
      if (token === selection.current) setRows(next.length ? next : [emptyDrawingRow(existing)]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.invalidDrawing);
    } finally {
      if (token === selection.current) setBusy(false);
    }
  };
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const entries = rows.map((row) => {
        if (!row.file) throw new Error(t.fileRequired);
        return {
          file: row.file,
          sheet: {
            ...row.sheet,
            name: row.sheet.name.trim(),
            sheetNumber: row.sheet.sheetNumber.trim(),
            uploadedAt: new Date().toISOString(),
            sizeBytes: row.file.size,
            status: 'Uploaded' as const,
          },
        };
      });
      await onAdd(entries);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.fileReadFailed);
    } finally {
      setBusy(false);
    }
  };
  const change = (index: number, patch: Partial<SheetMetadata>) =>
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, sheet: { ...row.sheet, ...patch } } : row)),
    );
  return { rows, busy, error, setError, selectFiles, submit, change };
}
