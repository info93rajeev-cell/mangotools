import type { SiteManagement, SiteWorker, WorkerPayment } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { ConfirmRemove } from './ConfirmRemove.tsx';
import { draftKey, editDraft } from './entryDrafts.ts';
import { hasWorkerRecords, removeOrDeactivateWorker, setWorkerActive } from './labourActions.ts';
import { PAID_VIA } from './paymentStrings.ts';
import { RowButtons } from './RowButtons.tsx';
import { absDecimalText, isNegativeAmount } from './siteDecimal.ts';
import type { SiteLedgerWorkerSummary } from './siteEngineSchemas.ts';
import { formatInr, formatSiteDate } from './siteFormat.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { newestFirst, type RowAction, useRemoval } from './useRemoval.ts';
import { WagePaymentForm } from './WagePaymentForm.tsx';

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

function PaymentLogRow({
  pay,
  action,
  setAction,
  ...props
}: LogProps & {
  pay: WorkerPayment;
  action: RowAction;
  setAction: (action: RowAction) => void;
}) {
  const { site, summaries, lang, busy, onUpdateSite } = props;
  const remove = useRemoval(site, lang, onUpdateSite);
  const name = site.workers.find((w) => w.id === pay.workerId)?.name ?? pay.workerId;
  const words = `${name}, ${formatInr(pay.amount)}, ${formatSiteDate(pay.date, lang)}`;
  const mine = action?.id === pay.id ? action.mode : null;
  return (
    <div class={css.paymentLogRow} data-payment-row={pay.id}>
      <div>
        <strong>{name}</strong> ·{' '}
        {pay.kind === 'advance' ? lb.paymentKindAdvance[lang] : lb.paymentKindWage[lang]}
        <p class={css.stageDateLine}>
          {formatSiteDate(pay.date, lang)} · {formatInr(pay.amount)}
          {pay.paidVia ? ` · ${PAID_VIA[pay.paidVia][lang]}` : ''}
          {pay.note ? ` · ${pay.note}` : ''}
        </p>
      </div>
      <RowButtons
        lang={lang}
        what={words}
        onEdit={() => setAction({ id: pay.id, mode: 'edit' })}
        onDelete={() => setAction({ id: pay.id, mode: 'delete' })}
      />
      {mine === 'delete' && (
        <div class={css.fullRow}>
          <ConfirmRemove
            lang={lang}
            busy={busy}
            what={words}
            onCancel={() => setAction(null)}
            onConfirm={() => {
              setAction(null);
              void remove('workerPayments', pay.id, words);
            }}
          />
        </div>
      )}
      {mine === 'edit' && (
        <div class={css.fullRow}>
          <WagePaymentForm
            draftId={draftKey(props.projectId, 'wage', pay.id)}
            id="cp-pay-edit"
            site={site}
            summaries={summaries}
            initial={pay}
            lang={lang}
            busy={busy}
            onUpdateSite={onUpdateSite}
            onClose={() => setAction(null)}
          />
        </div>
      )}
    </div>
  );
}

interface LogProps {
  projectId: string;
  site: SiteManagement;
  summaries: SiteLedgerWorkerSummary[] | null;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (updater: (prev: SiteManagement) => SiteManagement) => Promise<void>;
}

function PaymentLog(props: LogProps) {
  const [action, setAction] = useState<RowAction>(() =>
    editDraft(props.projectId, 'wage', props.site.workerPayments),
  );
  const { site, lang } = props;
  if (!site.workerPayments.length) return null;
  return (
    <section class={css.summaryPanel} aria-label={lb.recentPaymentsTitle[lang]}>
      <h3 class={css.summaryPanelTitle}>
        <CardIcon name="coins" />
        {lb.recentPaymentsTitle[lang]}
      </h3>
      {newestFirst(site.workerPayments).map((pay) => (
        <PaymentLogRow key={pay.id} pay={pay} action={action} setAction={setAction} {...props} />
      ))}
    </section>
  );
}

export function SitePaymentsPanel({
  projectId,
  site,
  summaries,
  lang,
  busy,
  onEditWorker,
  onUpdateSite,
}: {
  projectId: string;
  site: SiteManagement;
  summaries: SiteLedgerWorkerSummary[] | null;
  lang: SiteLanguage;
  busy: boolean;
  onEditWorker: (worker: SiteWorker) => void;
  onUpdateSite: (updater: (prev: SiteManagement) => SiteManagement) => Promise<void>;
}) {
  const [showPay, setShowPay] = useState(() => !editDraft(projectId, 'wage', site.workerPayments));
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const byId = new Map((summaries ?? []).map((item) => [item.workerId, item]));

  return (
    <div class={css.siteShell}>
      {site.workers.length > 0 && !showPay && (
        <Button onClick={() => setShowPay(true)}>{lb.addPaymentBtn[lang]}</Button>
      )}
      {site.workers.length > 0 && showPay && (
        <WagePaymentForm
          draftId={draftKey(projectId, 'wage')}
          onDismiss={() => setShowPay(false)}
          site={site}
          summaries={summaries}
          lang={lang}
          busy={busy}
          onUpdateSite={onUpdateSite}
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
      <PaymentLog {...{ projectId, site, summaries, lang, busy, onUpdateSite }} />
    </div>
  );
}
