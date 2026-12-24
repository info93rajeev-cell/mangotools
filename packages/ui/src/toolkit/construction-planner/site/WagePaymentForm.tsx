import type { PaidVia, SiteManagement, WorkerPayment } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { useBackLayer } from '../useBackLayer.ts';
import { paise } from './contract.ts';
import { DraftNote } from './DraftNote.tsx';
import { fill, moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { PAID_VIA, paymentStrings as ps } from './paymentStrings.ts';
import { money } from './savedLine.ts';
import type { SiteLedgerWorkerSummary } from './siteEngineSchemas.ts';
import { localTodayIso } from './siteFormat.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { useWageDraft } from './useWageDraft.ts';
import { workerWords } from './workerWords.ts';

export interface WageFormProps {
  draftId: string;
  onDismiss?: () => void;
  id?: string;
  site: SiteManagement;
  /** Null while the dues are being worked out. */
  summaries: readonly SiteLedgerWorkerSummary[] | null;
  lang: SiteLanguage;
  busy: boolean;
  /** Editing this saved payment instead of adding one. */
  initial?: WorkerPayment | undefined;
  workerId?: string | undefined;
  onClose?: (() => void) | undefined;
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>;
}

type Form = ReturnType<typeof useWageDraft>;

/** Nobody is chosen at first, so money is never written against the wrong man. */
function WorkerList({ form, props }: { form: Form; props: WageFormProps }) {
  const { site, lang } = props;
  const words = (due: bigint | null) => {
    if (due === null || due === 0n) return '';
    return due > 0n ? ` · ${mt.due[lang]} ${money(due)}` : ` · ${mt.advance[lang]} ${money(-due)}`;
  };
  return (
    <fieldset id={`${form.id}-worker`} class={`${css.fieldsetReset} ${page.wide}`}>
      <legend class={css.stageMetaLabel}>{lb.paymentWorkerLabel[lang]}</legend>
      <div class={page.chips}>
        {site.workers.map((w) => (
          <button
            key={w.id}
            type="button"
            data-pay-worker={w.id}
            aria-pressed={form.draft.workerId === w.id}
            onClick={() => form.patch({ workerId: w.id })}
          >
            {workerWords(w, site.workers)}
            {words(form.dueOf(w.id))}
          </button>
        ))}
      </div>
      {form.errors.of('worker') && (
        <p class={page.fieldError} role="alert">
          {form.errors.of('worker')}
        </p>
      )}
    </fieldset>
  );
}

function Fields({ form, lang }: { form: Form; lang: SiteLanguage }) {
  const { id, draft, patch, errors } = form;
  return (
    <>
      <Field id={`${id}-amount`} label={lb.paymentAmountLabel[lang]} error={errors.of('amount')}>
        <NumberField
          id={`${id}-amount`}
          prefix="₹"
          value={draft.amount}
          placeholder={`${mt.eg[lang]} 1000`}
          onValue={(v) => patch({ amount: v })}
        />
      </Field>
      <Field id={`${id}-kind`} label={lb.paymentKindLabel[lang]}>
        <Select
          id={`${id}-kind`}
          value={draft.kind}
          options={[
            { value: 'wage', label: lb.paymentKindWage[lang] },
            { value: 'advance', label: lb.paymentKindAdvance[lang] },
          ]}
          onValue={(v) => patch({ kind: v === 'advance' ? 'advance' : 'wage' })}
        />
      </Field>
      <Field id={`${id}-date`} label={lb.paymentDateLabel[lang]} error={errors.of('date')}>
        <input
          id={`${id}-date`}
          type="date"
          class={css.dateInput}
          max={localTodayIso()}
          value={draft.date}
          onInput={(e) => {
            if (e.currentTarget.value) patch({ date: e.currentTarget.value });
          }}
        />
      </Field>
      <Field id={`${id}-via`} label={ps.via[lang]}>
        <Select
          id={`${id}-via`}
          value={draft.paidVia}
          options={Object.entries(PAID_VIA).map(([value, label]) => ({
            value,
            label: label[lang],
          }))}
          onValue={(v) => patch({ paidVia: v as PaidVia })}
        />
      </Field>
      <div class={page.wide}>
        <Field id={`${id}-note`} label={lb.paymentNoteLabel[lang]}>
          <TextInput id={`${id}-note`} value={draft.note} onValue={(v) => patch({ note: v })} />
        </Field>
      </div>
    </>
  );
}

/** On a phone the question would otherwise open behind the bottom bar. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'center' });

/** More than is due is asked about, because one extra zero is easy to type. */
function OverDue({ form, lang }: { form: Form; lang: SiteLanguage }) {
  const due = form.draft.workerId ? form.dueOf(form.draft.workerId) : null;
  const amount = paise(form.draft.amount) ?? 0n;
  const owed = due !== null && due > 0n ? due : 0n;
  return (
    <div class={page.wide} ref={intoView}>
      <InlineAlert tone="warning" role="alert">
        <p>
          {fill(mt.overDue[lang], {
            due: money(owed),
            amount: money(amount),
            rest: money(amount - owed),
          })}
        </p>
        <div class={page.actions}>
          <Button size="sm" variant="primary" onClick={form.correct}>
            {mt.fixAmount[lang]}
          </Button>
          <Button size="sm" onClick={() => void form.save()}>
            {mt.yesAdvance[lang]}
          </Button>
        </div>
      </InlineAlert>
    </div>
  );
}

export function WagePaymentForm(props: WageFormProps) {
  const { lang, busy, summaries, initial, onClose = props.onDismiss } = props;
  const form = useWageDraft(props);
  useBackLayer(Boolean(onClose), () => onClose?.());
  return (
    <form
      id={form.id}
      class={`${page.card} ${page.form}`}
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <h3 class={page.wide}>{initial ? mt.edit[lang] : lb.addPaymentBtn[lang]}</h3>
      <DraftNote lang={lang} draft={form.typed} />
      <WorkerList form={form} props={props} />
      <Fields form={form} lang={lang} />
      {form.question === 'over' && <OverDue form={form} lang={lang} />}
      {form.question === 'large' && (
        <div class={page.wide} ref={intoView}>
          <InlineAlert tone="danger" role="alert">
            <p>{lb.largePaymentAsk[lang]}</p>
          </InlineAlert>
        </div>
      )}
      <div class={`${page.actions} ${page.wide}`}>
        <Button type="submit" variant="primary" disabled={busy || !summaries}>
          {initial ? mt.saveEdit[lang] : lb.savePaymentBtn[lang]}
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
