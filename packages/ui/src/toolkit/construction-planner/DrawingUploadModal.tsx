import { Button } from '../../primitives/Button.tsx';
import styles from './constructionPlanner.module.css';
import { DrawingUploadRows } from './DrawingUploadRows.tsx';
import type { DrawingEntry } from './drawingBatch.ts';
import { pickUploadText, uploadModalStrings as us } from './drawingUploadStrings.ts';
import controls from './plannerControls.module.css';
import { projectStrings as pt } from './site/projectStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { SheetMetadata } from './types.ts';
import { useDrawingUpload } from './useDrawingUpload.ts';
import { usePlannerDialog } from './usePlannerDialog.ts';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAddSheets: (entries: DrawingEntry[]) => Promise<void>;
  existingSheet?: SheetMetadata;
  lang?: SiteLanguage;
  /** For owners: only the photo or PDF. Sheet numbers and file rules are folded away. */
  simple?: boolean;
}
export function DrawingUploadModal({
  isOpen,
  onClose,
  onAddSheets,
  existingSheet,
  lang = 'en',
  simple = false,
}: Props) {
  const state = useDrawingUpload(onAddSheets, onClose, existingSheet);
  const dialogRef = usePlannerDialog(isOpen, () => {
    if (!state.busy) onClose();
  });
  if (!isOpen) return null;
  const missing = () => {
    if (state.rows.some((row) => !row.file)) return us.needFile;
    if (state.rows.some((row) => !row.sheet.sheetNumber.trim())) return us.needNumber;
    return state.rows.some((row) => !row.sheet.name.trim()) ? us.needTitle : null;
  };
  const submitLabel = state.busy
    ? pickUploadText(us.saving, lang)
    : pickUploadText(state.rows.length > 1 ? us.attachMany : us.attachOne, lang);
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
          <h2 id="drawing-upload-title">{pickUploadText(us.title, lang)}</h2>
          <Button icon="x" variant="ghost" disabled={state.busy} onClick={onClose}>
            {pickUploadText(us.close, lang)}
          </Button>
        </div>
        <form
          class={`${styles.modalForm} ${controls.form}`}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const issue = missing();
            if (issue) {
              state.setError(pickUploadText(issue, lang));
              event.currentTarget.querySelector<HTMLElement>('input:invalid')?.focus();
              return;
            }
            void state.submit();
          }}
        >
          {!simple && <p>{pickUploadText(us.dwgNotice, lang)}</p>}
          {existingSheet && <p>{pickUploadText(us.reattachNotice, lang)}</p>}
          <fieldset disabled={state.busy}>
            <label>
              {pickUploadText(simple ? pt.choosePlan : us.selectFile, lang)}
              <input
                type="file"
                multiple={!existingSheet}
                accept=".dxf,.pdf,.png,.jpg,.jpeg,.webp"
                onChange={(event) => void state.selectFiles([...(event.currentTarget.files ?? [])])}
              />
            </label>
            {simple ? (
              <details open={Boolean(state.error) || undefined}>
                <summary>{pt.moreInfo[lang]}</summary>
                <p>{pickUploadText(us.dwgNotice, lang)}</p>
                <DrawingUploadRows rows={state.rows} change={state.change} lang={lang} />
              </details>
            ) : (
              <DrawingUploadRows rows={state.rows} change={state.change} lang={lang} />
            )}
          </fieldset>
          {state.error && <p role="alert">{state.error}</p>}
          <div class={styles.conflictActions}>
            <Button disabled={state.busy} onClick={onClose}>
              {pickUploadText(us.cancel, lang)}
            </Button>
            <Button type="submit" variant="primary" disabled={state.busy}>
              {submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
