import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import css from './ownerPage.module.css';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

export function ConfirmRemove(props: {
  lang: SiteLanguage;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { lang, busy, onConfirm, onCancel } = props;
  return (
    <InlineAlert tone="warning" role="alert">
      <p>{ms.confirmDeletePrompt[lang]}</p>
      <div class={css.actions}>
        <Button size="sm" disabled={busy} onClick={onConfirm}>
          {ms.confirmYesBtn[lang]}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          {ms.cancelBtn[lang]}
        </Button>
      </div>
    </InlineAlert>
  );
}
