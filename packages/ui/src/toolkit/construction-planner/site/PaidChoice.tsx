import { Field } from '../../../primitives/Field.tsx';
import { NumberField } from '../../../primitives/inputs.tsx';
import type { PaidMode } from './materialsMoneyActions.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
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

/** Paid in full, a part, or on credit. Nothing is chosen until the user presses one. */
export function PaidChoice(props: {
  /** Box ids are `${id}-paid` for the buttons and `${id}-part` for the figure. */
  id: string;
  mode: PaidMode | undefined;
  amount: string;
  lang: SiteLanguage;
  error?: string | null;
  onPatch: (next: { paidMode?: PaidMode; paidAmount?: string }) => void;
}) {
  const { id, mode, amount, lang, error, onPatch } = props;
  return (
    <div class={`${page.wide} ${page.stack}`}>
      <fieldset id={`${id}-paid`} class={css.fieldsetReset}>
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
      {error && mode !== 'part' && (
        <p class={page.fieldError} role="alert">
          {error}
        </p>
      )}
      {mode === 'part' && (
        <Field id={`${id}-part`} label={ms.paidAmountLabel[lang]} error={error}>
          <NumberField
            id={`${id}-part`}
            prefix="₹"
            value={amount}
            placeholder={`${mt.eg[lang]} 10000`}
            onValue={(v) => onPatch({ paidAmount: v })}
          />
        </Field>
      )}
    </div>
  );
}
