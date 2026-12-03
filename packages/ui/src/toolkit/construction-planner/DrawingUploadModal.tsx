import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import styles from './constructionPlanner.module.css';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { checkedDrawing } from './drawingFiles.ts';
import controls from './plannerControls.module.css';
import type { DrawingCategory, SheetMetadata } from './types.ts';
import { usePlannerDialog } from './usePlannerDialog.ts';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAddSheet: (sheet: SheetMetadata, file: File) => Promise<void>;
  existingSheet?: SheetMetadata;
}
export function DrawingUploadModal({ isOpen, onClose, onAddSheet, existingSheet }: Props) {
  const [category, setCategory] = useState<DrawingCategory>(
    existingSheet?.category ?? 'structural',
  );
  const [sheetNumber, setNumber] = useState(existingSheet?.sheetNumber ?? '');
  const [name, setName] = useState(existingSheet?.name ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const dialogRef = usePlannerDialog(isOpen, () => {
    if (!busy) onClose();
  });
  if (!isOpen) return null;
  const selectFile = async (selected: File | null) => {
    setFile(null);
    setError('');
    try {
      setFile(await checkedDrawing(selected));
    } catch (e) {
      setError(e instanceof Error ? e.message : t.invalidDrawing);
    }
  };
  const submit = async (event: preact.JSX.TargetedEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const drawing = await checkedDrawing(file);
      await onAddSheet(
        {
          id: existingSheet?.id ?? crypto.randomUUID(),
          category,
          sheetNumber: sheetNumber.trim(),
          name: name.trim(),
          revision: existingSheet?.revision ?? 'R1',
          sizeBytes: drawing.size,
          uploadedAt: new Date().toISOString(),
          status: 'Uploaded',
        },
        drawing,
      );
      setFile(null);
      setNumber('');
      setName('');
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.fileReadFailed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      ref={dialogRef}
      class={styles.modalOverlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawing-upload-title"
    >
      <div class={styles.modalDialog}>
        <div class={styles.modalHeader}>
          <h2 id="drawing-upload-title">{t.uploadDrawingsBtn}</h2>
          <button type="button" aria-label={t.btnClose} disabled={busy} onClick={onClose}>
            ×
          </button>
        </div>
        <form onSubmit={submit} class={`${styles.modalForm} ${controls.form}`}>
          <p>{t.dwgNotSupportedNotice}</p>
          {existingSheet && <p>{t.reattachNotice}</p>}
          <label>
            {t.drawingCategory}
            <select
              value={category}
              onChange={(e) => setCategory(e.currentTarget.value as DrawingCategory)}
            >
              <option value="architectural">{t.archPlanLabel}</option>
              <option value="structural">{t.structPlanLabel}</option>
              <option value="section-elevation">{t.secElevLabel}</option>
              <option value="member-details">{t.memberDetailsLabel}</option>
            </select>
          </label>
          <label>
            {t.sheetNumber}
            <input required value={sheetNumber} onInput={(e) => setNumber(e.currentTarget.value)} />
          </label>
          <label>
            {t.sheetTitle}
            <input required value={name} onInput={(e) => setName(e.currentTarget.value)} />
          </label>
          <label>
            {t.selectDrawing}
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => void selectFile(e.currentTarget.files?.[0] ?? null)}
            />
          </label>
          {file && <p>{file.name}</p>}
          {error && <p role="alert">{error}</p>}
          <div class={styles.conflictActions}>
            <Button variant="secondary" disabled={busy} onClick={onClose}>
              {t.btnCancel}
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={busy || !file || !sheetNumber.trim() || !name.trim()}
            >
              {busy ? t.autoSaveSaving : t.attachSheet}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
