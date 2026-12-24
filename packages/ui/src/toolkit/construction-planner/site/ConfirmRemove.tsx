import { useEffect, useRef } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { moneyText as mt } from './moneyDoorStrings.ts';
import css from './ownerPage.module.css';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

/** Sits under the pressed row, names the entry and takes the focus. */
export function ConfirmRemove(props: {
  lang: SiteLanguage;
  busy: boolean;
  /** The entry in words: what, how much, which day. */
  what: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { lang, busy, what, onConfirm, onCancel } = props;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
    box.current?.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <div ref={box} tabIndex={-1} data-confirm-remove="">
      <InlineAlert tone="warning" role="alert">
        <p>
          <strong>{what}</strong> {mt.deleteAsk[lang]}
        </p>
        <div class={css.actions}>
          <Button size="sm" disabled={busy} onClick={onConfirm}>
            {ms.confirmYesBtn[lang]}
          </Button>
          <Button size="sm" variant="ghost" onClick={onCancel}>
            {ms.cancelBtn[lang]}
          </Button>
        </div>
      </InlineAlert>
    </div>
  );
}
