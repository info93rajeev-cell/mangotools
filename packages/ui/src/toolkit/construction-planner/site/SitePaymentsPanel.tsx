import type { PaidVia, SiteManagement, SiteWorker, WorkerPayment } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { ConfirmRemove } from './ConfirmRemove.tsx';
import {
  addWorkerPaymentEntry,
  hasWorkerRecords,
  isValidMoney,
  removeOrDeactivateWorker,
  removeWorkerPaymentEntry,
  setWorkerActive,
} from './labourActions.ts';
import { plainNumber } from './moneyInput.ts';
import { PAID_VIA, paymentStrings as ps } from './paymentStrings.ts';
import { absDecimalText, isNegativeAmount } from './siteDecimal.ts';
import type { SiteLedgerWorkerSummary } from './siteEngineSchemas.ts';
import { formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';

export function formatWorkerBalanceLabel(balance: string, lang: SiteLanguage): string {
  if (balance === '0.00' || balance === '0') return lb.settledLabel[lang];
  if (isNegativeAmount(balance)) {
    return `${lb.advanceBalancePrefix[lang]}: ${formatInr(absDecimalText(balance))}`;
  }
  return `${lb.toPayStatusPrefix[lang]}: ${formatInr(balance)}`;
}

function WorkerBalanceCard({
  worker,
  summary,
  confirmDeleteId,
  hasRecords,
  lang,
  busy,
  onEdit,
  onRequestRemove,
  onConfirmRemove,
  onCancelRemove,
  onReactivate,
}: {
  worker: SiteWorker;
  summary: SiteLedgerWorkerSummary | undefined;
  confirmDeleteId: string | null;
  hasRecords: boolean;
  lang: SiteLanguage;
  busy: boolean;
  onEdit: () => void;
  onRequestRemove: () => void;
  onConfirmRemove: () => void;
  onCancelRemove: () => void;
  onReactivate: () => void;
}) {
  const balance = summary?.balance ?? null;
  const balTone =
    balance === null || balance === '0.00'
      ? css.badgePending
      : isNegativeAmount(balance)
        ? css.badgeHold
        : css.badgeActive;

  return (
    <article class={css.workerRowCard} data-balance-worker={worker.id}>
      <div class={css.workerRowTop}>
        <div>
          <span class={css.stageName}>{worker.name}</span>{' '}
          {!worker.active && <span class={css.stageFloorPill}>{lb.inactiveTag[lang]}</span>}
          <p class={css.stageDateLine}>
            {worker.trade} · {formatInr(worker.dailyWage)}/{lang === 'hi' ? 'दिन' : 'day'}
            {worker.phone ? ` · ${worker.phone}` : ''}
          </p>
        </div>
        <span class={balTone}>{balance ? formatWorkerBalanceLabel(balance, lang) : '—'}</span>
      </div>
      <p class={css.stageDateLine}>
        {lb.earnedLabel[lang]}: {summary ? formatInr(summary.earned) : '—'} · {lb.paidLabel[lang]}:{' '}
        {summary ? formatInr(summary.paid) : '—'}
      </p>
      <div class={css.modeCluster}>
        <Button variant="secondary" disabled={busy} onClick={onEdit}>
          {lb.editWorkerBtn[lang]}
        </Button>
        {worker.active ? (
          <Button variant="ghost" disabled={busy} onClick={onRequestRemove}>
            {lb.deactivateBtn[lang]}
          </Button>
        ) : (
          <Button variant="secondary" disabled={busy} onClick={onReactivate}>
            {lb.reactivateBtn[lang]}
          </Button>
        )}
      </div>
      {confirmDeleteId === worker.id && (
        <InlineAlert tone="warning" role="alert">
          <p>
            {hasRecords ? lb.deactivateConfirmWithRecords[lang] : lb.deleteWorkerConfirmEmpty[lang]}
          </p>
          <div class={css.modeCluster}>
            <Button variant="secondary" disabled={busy} onClick={onConfirmRemove}>
              {lb.confirmRemoveBtn[lang]}
            </Button>
            <Button variant="ghost" onClick={onCancelRemove}>
              {s.cancelWizardBtn[lang]}
            </Button>
          </div>
        </InlineAlert>
      )}
    </article>
  );
}

function PaymentAmountAndDateFields({
  amount,
  date,
  note,
  lang,
  onAmount,
  onDate,
  onNote,
}: {
  amount: string;
  date: string;
  note: string;
  lang: SiteLanguage;
  onAmount: (val: string) => void;
  onDate: (val: string) => void;
  onNote: (val: string) => void;
}) {
  return (
    <>
      <div class={css.stageInputsGrid}>
        <Field id="cp-pay-amount" label={lb.paymentAmountLabel[lang]}>
          <NumberField
            id="cp-pay-amount"
            prefix="₹"
            value={amount}
            placeholder="1000"
            onValue={onAmount}
          />
        </Field>
        <Field id="cp-pay-date" label={lb.paymentDateLabel[lang]}>
          <input
            id="cp-pay-date"
            type="date"
            class={css.dateInput}
            max={localTodayIso()}
            value={date}
            onInput={(e) => {
              if (e.currentTarget.value) onDate(e.currentTarget.value);
            }}
          />
        </Field>
      </div>
      <Field id="cp-pay-note" label={lb.paymentNoteLabel[lang]}>
        <TextInput id="cp-pay-note" value={note} onValue={onNote} />
      </Field>
    </>
  );
}

/** Above this a second press is asked for, because one extra zero is easy to type. */
const LARGE_PAYMENT = 50000;

function PaymentEntryForm({
  workers,
  lang,
  busy,
  onSave,
}: {
  workers: SiteWorker[];
  lang: SiteLanguage;
  busy: boolean;
  onSave: (draft: Omit<WorkerPayment, 'id'>) => void;
}) {
  const [workerId, setWorkerId] = useState(workers[0]?.id ?? '');
  const [kind, setKind] = useState<'wage' | 'advance'>('wage');
  const [date, setDate] = useState(localTodayIso());
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [paidVia, setPaidVia] = useState<PaidVia>('cash');
  const [bigAmount, setBigAmount] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event: Event) => {
    event.preventDefault();
    const targetWorker = workerId || workers[0]?.id || '';
    if (!targetWorker || !isValidMoney(amount)) return setError(ps.badAmount[lang]);
    if (date > localTodayIso()) return setError(ms.futureDateError[lang]);
    if (Number(plainNumber(amount)) > LARGE_PAYMENT && bigAmount !== amount) {
      setBigAmount(amount);
      return setError(`${formatInr(plainNumber(amount))}: ${lb.largePaymentAsk[lang]}`);
    }
    setError('');
    onSave({ workerId: targetWorker, kind, date, amount, note, paidVia });
    setAmount('');
    setNote('');
  };

  return (
    <form class={css.formCard} onSubmit={handleSubmit}>
      <h3 class={css.stageSubheading}>{lb.addPaymentBtn[lang]}</h3>
      <div class={css.stageInputsGrid}>
        <Field id="cp-pay-worker" label={lb.paymentWorkerLabel[lang]}>
          <Select
            id="cp-pay-worker"
            value={workerId || workers[0]?.id || ''}
            options={workers.map((w) => ({ value: w.id, label: w.name }))}
            onValue={setWorkerId}
          />
        </Field>
        <Field id="cp-pay-kind" label={lb.paymentKindLabel[lang]}>
          <Select
            id="cp-pay-kind"
            value={kind}
            options={[
              { value: 'wage', label: lb.paymentKindWage[lang] },
              { value: 'advance', label: lb.paymentKindAdvance[lang] },
            ]}
            onValue={(v) => setKind(v === 'advance' ? 'advance' : 'wage')}
          />
        </Field>
      </div>
      <Field id="cp-pay-via" label={ps.via[lang]}>
        <Select
          id="cp-pay-via"
          value={paidVia}
          options={Object.entries(PAID_VIA).map(([value, label]) => ({
            value,
            label: label[lang],
          }))}
          onValue={(v) => setPaidVia(v as PaidVia)}
        />
      </Field>
      <PaymentAmountAndDateFields
        amount={amount}
        date={date}
        note={note}
        lang={lang}
        onAmount={(v) => {
          setAmount(v);
          if (error) setError('');
        }}
        onDate={setDate}
        onNote={setNote}
      />
      {error && (
        <InlineAlert tone="danger" role="alert">
          <p>{error}</p>
        </InlineAlert>
      )}
      <div>
        <Button type="submit" variant="primary" class={css.primaryCta} disabled={busy}>
          {lb.savePaymentBtn[lang]}
        </Button>
      </div>
    </form>
  );
}

export function SitePaymentsPanel({
  site,
  summaries,
  lang,
  busy,
  onEditWorker,
  onUpdateSite,
}: {
  site: SiteManagement;
  summaries: SiteLedgerWorkerSummary[] | null;
  lang: SiteLanguage;
  busy: boolean;
  onEditWorker: (worker: SiteWorker) => void;
  onUpdateSite: (updater: (prev: SiteManagement) => SiteManagement) => Promise<void>;
}) {
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [askedPay, setAskedPay] = useState<string | null>(null);
  const byId = new Map((summaries ?? []).map((item) => [item.workerId, item]));
  const nameById = new Map(site.workers.map((w) => [w.id, w.name]));

  return (
    <div class={css.siteShell}>
      {site.workers.length > 0 && (
        <PaymentEntryForm
          workers={site.workers}
          lang={lang}
          busy={busy}
          onSave={(draft) => void onUpdateSite((prev) => addWorkerPaymentEntry(prev, draft))}
        />
      )}
      <div class={css.workerList}>
        {site.workers.map((w) => (
          <WorkerBalanceCard
            key={w.id}
            worker={w}
            summary={byId.get(w.id)}
            confirmDeleteId={confirmRemoveId}
            hasRecords={hasWorkerRecords(site, w.id)}
            lang={lang}
            busy={busy}
            onEdit={() => onEditWorker(w)}
            onRequestRemove={() => setConfirmRemoveId(w.id)}
            onConfirmRemove={() => {
              setConfirmRemoveId(null);
              void onUpdateSite((prev) => removeOrDeactivateWorker(prev, w.id));
            }}
            onCancelRemove={() => setConfirmRemoveId(null)}
            onReactivate={() => void onUpdateSite((prev) => setWorkerActive(prev, w.id, true))}
          />
        ))}
      </div>
      {site.workerPayments.length > 0 && (
        <section class={css.summaryPanel} aria-label={lb.recentPaymentsTitle[lang]}>
          <h3 class={css.summaryPanelTitle}>{lb.recentPaymentsTitle[lang]}</h3>
          {[...site.workerPayments].reverse().map((pay) => (
            <div key={pay.id} class={css.paymentLogRow}>
              {askedPay === pay.id && (
                <ConfirmRemove
                  lang={lang}
                  busy={busy}
                  onCancel={() => setAskedPay(null)}
                  onConfirm={() => {
                    setAskedPay(null);
                    void onUpdateSite((prev) => removeWorkerPaymentEntry(prev, pay.id));
                  }}
                />
              )}
              <div>
                <strong>{nameById.get(pay.workerId) ?? pay.workerId}</strong> ·{' '}
                {pay.kind === 'advance' ? lb.paymentKindAdvance[lang] : lb.paymentKindWage[lang]}
                <p class={css.stageDateLine}>
                  {formatSiteDate(pay.date, lang)} · {formatInr(pay.amount)}
                  {pay.paidVia ? ` · ${PAID_VIA[pay.paidVia][lang]}` : ''}
                  {pay.note ? ` · ${pay.note}` : ''}
                </p>
              </div>
              <Button variant="ghost" disabled={busy} onClick={() => setAskedPay(pay.id)}>
                {lb.deleteEntryBtn[lang]}
              </Button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
