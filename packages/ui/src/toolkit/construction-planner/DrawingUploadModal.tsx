import { Button } from '../../primitives/Button.tsx';
import styles from './constructionPlanner.module.css';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { DrawingUploadRows } from './DrawingUploadRows.tsx';
import type { DrawingEntry } from './drawingBatch.ts';
import controls from './plannerControls.module.css';
import type { SheetMetadata } from './types.ts';
import { useDrawingUpload } from './useDrawingUpload.ts';
import { usePlannerDialog } from './usePlannerDialog.ts';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAddSheets: (entries: DrawingEntry[]) => Promise<void>;
  existingSheet?: SheetMetadata;
}
export function DrawingUploadModal({ isOpen, onClose, onAddSheets, existingSheet }: Props) {
  const state = useDrawingUpload(onAddSheets, onClose, existingSheet);
  const dialogRef = usePlannerDialog(isOpen, () => {
    if (!state.busy) onClose();
  });
  if (!isOpen) return null;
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
          <Button icon="x" variant="ghost" disabled={state.busy} onClick={onClose}>
            {t.btnClose}
          </Button>
        </div>
        <form
          class={`${styles.modalForm} ${controls.form}`}
          onSubmit={(event) => {
            event.preventDefault();
            void state.submit();
          }}
        >
          <p>{t.dwgNotSupportedNotice}</p>
          {existingSheet && <p>{t.reattachNotice}</p>}
          <fieldset disabled={state.busy}>
            <DrawingUploadRows rows={state.rows} change={state.change} />
            <label>
              {t.selectDrawing}
              <input
                type="file"
                multiple={!existingSheet}
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={(event) => void state.selectFiles([...(event.currentTarget.files ?? [])])}
              />
            </label>
          </fieldset>
          {state.error && <p role="alert">{state.error}</p>}
          <div class={styles.conflictActions}>
            <Button disabled={state.busy} onClick={onClose}>
              {t.btnCancel}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={
                state.busy ||
                state.rows.some(
                  (row) => !row.file || !row.sheet.sheetNumber.trim() || !row.sheet.name.trim(),
                )
              }
            >
              {state.busy
                ? t.autoSaveSaving
                : state.rows.length > 1
                  ? t.attachSheets
                  : t.attachSheet}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
