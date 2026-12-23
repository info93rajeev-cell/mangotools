import type { SiteExpense, SiteStage } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { type ExpenseDraft, validateExpenseDraft } from './materialsMoneyActions.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import {
  EXPENSE_CATEGORY_LABELS,
  siteMaterialsStrings as ms,
  siteMoneyStrings as my,
} from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { floorLabel, stageTemplateById } from './stageStrings.ts';

const CATEGORIES: readonly SiteExpense['category'][] = [
  'contractor',
  'professional',
  'approval',
  'equipment',
  'transport',
  'other',
];

const categoryOptions = (lang: SiteLanguage) =>
  CATEGORIES.map((id) => ({ value: id, label: EXPENSE_CATEGORY_LABELS[id][lang] }));

function stageLabelForSelect(stage: SiteStage, lang: SiteLanguage): string {
  const base = stage.customName ?? stageTemplateById(stage.templateId)?.[lang] ?? stage.templateId;
  const fl = floorLabel(stage.floor, lang);
  return fl ? `${base} (${fl})` : base;
}

const stageOptions = (stages: SiteStage[], lang: SiteLanguage) => [
  { value: '', label: ms.noStageOption[lang] },
  ...stages.map((st) => ({ value: st.id, label: stageLabelForSelect(st, lang) })),
];

export function SiteExpenseForm({
  stages,
  todayIso,
  lang,
  busy,
  onClose,
  onSave,
}: {
  stages: SiteStage[];
  todayIso: string;
  lang: SiteLanguage;
  busy: boolean;
  onClose?: () => void;
  onSave: (entry: SiteExpense) => Promise<void>;
}) {
  const [draft, setDraft] = useState<ExpenseDraft>(() => ({
    date: todayIso,
    category: 'contractor',
    description: '',
    amount: '',
    paidAmount: '',
    stageId: '',
  }));
  const [error, setError] = useState('');

  const patch = (next: Partial<ExpenseDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    if (error) setError('');
  };

  const handleSubmit = (event: Event) => {
    event.preventDefault();
    const res = validateExpenseDraft(draft, lang);
    if (res.error || !res.entry) return setError(res.error ?? my.expenseDescError[lang]);
    setError('');
    void onSave(res.entry);
    setDraft((prev) => ({ ...prev, description: '', amount: '', paidAmount: '' }));
  };

  return (
    <form class={`${page.card} ${page.form}`} onSubmit={handleSubmit}>
      <h3 class={page.wide}>{my.addExpenseHeading[lang]}</h3>
      <Field id="cp-exp-cat" label={my.categoryLabel[lang]}>
        <Select
          id="cp-exp-cat"
          value={draft.category}
          options={categoryOptions(lang)}
          onValue={(v) => patch({ category: v as SiteExpense['category'] })}
        />
      </Field>
      <Field id="cp-exp-date" label={ms.dateLabel[lang]}>
        <input
          id="cp-exp-date"
          type="date"
          class={css.dateInput}
          value={draft.date}
          onInput={(e) => {
            if (e.currentTarget.value) patch({ date: e.currentTarget.value });
          }}
        />
      </Field>
      <div class={page.wide}>
        <Field id="cp-exp-desc" label={my.descLabel[lang]}>
          <TextInput
            id="cp-exp-desc"
            value={draft.description}
            onValue={(v) => patch({ description: v })}
          />
        </Field>
      </div>
      <Field id="cp-exp-amount" label={my.amountLabel[lang]}>
        <NumberField
          id="cp-exp-amount"
          prefix="₹"
          value={draft.amount}
          placeholder="3500"
          onValue={(v) => patch({ amount: v })}
        />
      </Field>
      <Field id="cp-exp-paid" label={ms.paidAmountLabel[lang]}>
        <NumberField
          id="cp-exp-paid"
          prefix="₹"
          value={draft.paidAmount}
          placeholder="3500"
          onValue={(v) => patch({ paidAmount: v })}
        />
      </Field>
      <div class={page.wide}>
        <Field id="cp-exp-stage" label={ms.stageLinkLabel[lang]}>
          <Select
            id="cp-exp-stage"
            value={draft.stageId}
            options={stageOptions(stages, lang)}
            onValue={(v) => patch({ stageId: v })}
          />
        </Field>
      </div>
      {error && (
        <div class={page.wide}>
          <InlineAlert tone="danger" role="alert">
            <p>{error}</p>
          </InlineAlert>
        </div>
      )}
      <div class={`${page.actions} ${page.wide}`}>
        <Button type="submit" variant="primary" disabled={busy}>
          {my.saveExpenseBtn[lang]}
        </Button>
        {onClose && (
          <Button variant="ghost" onClick={onClose}>
            {pg.close[lang]}
          </Button>
        )}
      </div>
    </form>
  );
}
