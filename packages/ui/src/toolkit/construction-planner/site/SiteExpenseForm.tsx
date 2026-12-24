import type { SiteExpense, SiteManagement, SiteStage } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { useBackLayer } from '../useBackLayer.ts';
import { DraftNote } from './DraftNote.tsx';
import { TargetFields } from './ExpenseTarget.tsx';
import { isLinked, looksLikeWage, needsTarget } from './entryEdit.ts';
import type { ExpenseDraft } from './materialsMoneyActions.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { PaidChoice } from './PaidChoice.tsx';
import {
  EXPENSE_CATEGORY_LABELS,
  siteMaterialsStrings as ms,
  siteMoneyStrings as my,
} from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { floorLabel, stageTemplateById } from './stageStrings.ts';
import { useExpenseDraft } from './useExpenseDraft.ts';

const CATEGORIES: readonly SiteExpense['category'][] = [
  'contractor',
  'professional',
  'approval',
  'equipment',
  'transport',
  'other',
];

const categoryOptions = (lang: SiteLanguage) => [
  { value: '', label: mt.chooseType[lang] },
  ...CATEGORIES.map((id) => ({ value: id as string, label: EXPENSE_CATEGORY_LABELS[id][lang] })),
];

function stageLabelForSelect(stage: SiteStage, lang: SiteLanguage): string {
  const base = stage.customName ?? stageTemplateById(stage.templateId)?.[lang] ?? stage.templateId;
  const fl = floorLabel(stage.floor, lang);
  return fl ? `${base} (${fl})` : base;
}

const stageOptions = (stages: SiteStage[], lang: SiteLanguage) => [
  { value: '', label: ms.noStageOption[lang] },
  ...stages.map((st) => ({ value: st.id, label: stageLabelForSelect(st, lang) })),
];

export interface ExpenseFormProps {
  draftId: string;
  id?: string;
  site: SiteManagement;
  todayIso: string;
  lang: SiteLanguage;
  busy: boolean;
  /** Editing this saved entry instead of adding one. */
  initial?: SiteExpense | undefined;
  preset?: Partial<ExpenseDraft> | undefined;
  onClose?: (() => void) | undefined;
  /** Opens the worker payment instead, when the words are about wages. */
  onWorker?: (() => void) | undefined;
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>;
}

type Draft = ReturnType<typeof useExpenseDraft>;

function MainFields({ form, props }: { form: Draft; props: ExpenseFormProps }) {
  const { lang, todayIso, initial } = props;
  const { id, draft, patch, errors } = form;
  return (
    <>
      <Field id={`${id}-cat`} label={my.categoryLabel[lang]} error={errors.of('cat')}>
        <Select
          id={`${id}-cat`}
          value={draft.category}
          disabled={isLinked(initial)}
          options={categoryOptions(lang)}
          onValue={(v) => patch({ category: v as ExpenseDraft['category'] })}
        />
      </Field>
      <Field id={`${id}-date`} label={ms.dateLabel[lang]} error={errors.of('date')}>
        <input
          id={`${id}-date`}
          type="date"
          max={todayIso}
          class={css.dateInput}
          value={draft.date}
          onInput={(e) => {
            if (e.currentTarget.value) patch({ date: e.currentTarget.value });
          }}
        />
      </Field>
      <div class={page.wide}>
        <Field id={`${id}-desc`} label={my.descLabel[lang]} error={errors.of('desc')}>
          <TextInput
            id={`${id}-desc`}
            value={draft.description}
            onValue={(v) => patch({ description: v })}
          />
        </Field>
      </div>
      <Field id={`${id}-amount`} label={my.amountLabel[lang]} error={errors.of('amount')}>
        <NumberField
          id={`${id}-amount`}
          prefix="₹"
          value={draft.amount}
          placeholder={`${mt.eg[lang]} 3500`}
          onValue={(v) => patch({ amount: v })}
        />
      </Field>
    </>
  );
}

function WageQuestion({ lang, onWorker, onKeep }: WageProps) {
  return (
    <div class={page.wide}>
      <InlineAlert tone="warning" role="alert">
        <p>{mt.wageAsk[lang]}</p>
        <div class={page.actions}>
          {onWorker && (
            <Button size="sm" variant="primary" onClick={onWorker}>
              {mt.wageGo[lang]}
            </Button>
          )}
          <Button size="sm" onClick={onKeep}>
            {mt.wageKeep[lang]}
          </Button>
        </div>
      </InlineAlert>
    </div>
  );
}
interface WageProps {
  lang: SiteLanguage;
  onWorker?: (() => void) | undefined;
  onKeep: () => void;
}

export function SiteExpenseForm(props: ExpenseFormProps) {
  const { site, lang, busy, onClose, initial } = props;
  const form = useExpenseDraft(props);
  const { id, draft, patch, errors } = form;
  const [asked, setAsked] = useState(false);
  const target = needsTarget(site, draft, initial);
  /** Stage money and advances are cash already given, so there is nothing to ask. */
  const given = isLinked(initial) || (target && draft.target !== '');

  const handleSubmit = (event: Event) => {
    event.preventDefault();
    const wage = !initial && !asked && looksLikeWage(draft.description, site.workers);
    if (wage && draft.category !== 'contractor') return form.askWage();
    void form.submit();
  };

  useBackLayer(Boolean(onClose), () => onClose?.());
  return (
    <form id={id} class={`${page.card} ${page.form}`} onSubmit={handleSubmit}>
      <h3 class={page.wide}>
        <CardIcon name="pencil" />
        {initial ? mt.edit[lang] : my.addExpenseHeading[lang]}
      </h3>
      <DraftNote lang={lang} draft={form.typed} />
      <MainFields form={form} props={props} />
      {target && <TargetFields site={site} lang={lang} form={form} />}
      {given ? (
        <p class={`${page.muted} ${page.wide}`}>{mt.givenNow[lang]}</p>
      ) : (
        <PaidChoice
          id={id}
          mode={draft.paidMode}
          amount={draft.paidAmount}
          lang={lang}
          error={errors.of('paid')}
          onPatch={patch}
        />
      )}
      {!isLinked(initial) && (!target || draft.target === 'advance' || !draft.target) && (
        <div class={page.wide}>
          <Field id={`${id}-stage`} label={ms.stageLinkLabel[lang]}>
            <Select
              id={`${id}-stage`}
              value={draft.stageId}
              options={stageOptions(site.stages, lang)}
              onValue={(v) => patch({ stageId: v })}
            />
          </Field>
        </div>
      )}
      {form.wageAsked && (
        <WageQuestion
          lang={lang}
          onWorker={props.onWorker}
          onKeep={() => {
            setAsked(true);
            void form.submit();
          }}
        />
      )}
      <div class={`${page.actions} ${page.wide}`}>
        <Button type="submit" variant="primary" disabled={busy}>
          {initial ? mt.saveEdit[lang] : my.saveExpenseBtn[lang]}
        </Button>
        {onClose && (
          <Button
            variant="ghost"
            onClick={() => {
              form.typed.clear();
              onClose();
            }}
          >
            {pg.close[lang]}
          </Button>
        )}
      </div>
    </form>
  );
}
