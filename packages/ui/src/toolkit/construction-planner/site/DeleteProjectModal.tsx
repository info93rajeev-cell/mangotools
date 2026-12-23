import { Button } from '../../../primitives/Button.tsx';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import menuCss from './projectMenu.module.css';
import { projectStrings as pt } from './projectStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import css from './weeklyReport.module.css';

/** Asks with the name of the project, and offers the backup before the one step without return. */
export function DeleteProjectModal(props: {
  name: string;
  lang: SiteLanguage;
  busy: boolean;
  onBackup: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { name, lang, busy, onBackup, onDelete, onClose } = props;
  const dialog = usePlannerDialog(true, onClose);
  return (
    <div
      ref={dialog}
      class={css.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-project-heading"
    >
      <div class={css.dialog}>
        <h2 id="delete-project-heading" class={css.title}>
          {pt.deleteAskFmt(name, lang)}
        </h2>
        <p class={menuCss.dialogText}>{pt.deleteBody[lang]}</p>
        <div class={css.actions}>
          <Button variant="primary" icon="download" onClick={onBackup}>
            {pt.backupFirst[lang]}
          </Button>
          <Button icon="trash-2" disabled={busy} onClick={onDelete}>
            {pt.deleteYes[lang]}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {s.cancelWizardBtn[lang]}
          </Button>
        </div>
      </div>
    </div>
  );
}
