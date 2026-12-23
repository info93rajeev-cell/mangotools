import { Field } from '../../../primitives/Field.tsx';
import { NumberField } from '../../../primitives/inputs.tsx';
import type { PaidMode } from './materialsMoneyActions.ts';
import page from './ownerPage.module.css';
import { paymentStrings as ps } from './paymentStrings.ts';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';

const MODES: readonly [PaidMode, 'paidFull' | 'paidPart' | 'paidNone'][] = [
  ['full', 'paidFull'],
  ['part', 'paidPart'],
  ['none', 'paidNone'],
];

/** Paid in full, a part, or not yet. An empty box no longer decides this silently. */
export function PaidChoice(props: {
  id: string;
  mode: PaidMode;
  amount: string;
  lang: SiteLanguage;
  onPatch: (next: { paidMode?: PaidMode; paidAmount?: string }) => void;
}) {
  const { id, mode, amount, lang, onPatch } = props;
  return (
    <div class={`${page.wide} ${page.stack}`}>
      <fieldset class={css.fieldsetReset}>
        <legend class={css.stageMetaLabel}>{ps.paidQuestion[lang]}</legend>
        <div class={page.chips}>
          {MODES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              data-paid-mode={value}
              aria-pressed={mode === value}
              onClick={() => onPatch({ paidMode: value })}
            >
              {ps[label][lang]}
            </button>
          ))}
        </div>
      </fieldset>
      {mode === 'part' && (
        <Field id={id} label={ms.paidAmountLabel[lang]}>
          <NumberField
            id={id}
            prefix="₹"
            value={amount}
            placeholder="10000"
            onValue={(v) => onPatch({ paidAmount: v })}
          />
        </Field>
      )}
    </div>
  );
}
