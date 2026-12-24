import { InlineAlert } from '../../../primitives/feedback.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { paise, rupees } from './contract.ts';
import page from './ownerPage.module.css';
import { paymentStrings as ps } from './paymentStrings.ts';
import type { EngineResponse } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { formatInr } from './siteFormat.ts';
import { siteMoneyStrings as my } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

/** Engine totals can be below zero, which a typed amount never is. */
function signedPaise(text: string): bigint {
  const value = paise(text.replace(/^-/, '')) ?? 0n;
  return text.startsWith('-') ? -value : value;
}

const show = (amount: string | null | undefined) => (amount ? formatInr(amount) : '—');

interface OutProps {
  out: SiteLedgerOutput;
  lang: SiteLanguage;
}

/** Contractor money already agreed, so the budget left is never read as free money. */
function PromisedBox({ out, lang }: OutProps) {
  const promised = signedPaise(out.contractorDue) + signedPaise(out.contractorLater);
  if (promised <= 0n) return null;
  return (
    <div data-promised="">
      <span>{ps.contractorLater[lang]}</span>
      <strong>{formatInr(out.contractorLater)}</strong>
      {out.budgetRemaining && (
        <span>
          {ps.afterPromises[lang]}: {formatInr(rupees(signedPaise(out.budgetRemaining) - promised))}
        </span>
      )}
    </div>
  );
}

function AdvanceBox({ out, lang }: OutProps) {
  if (out.workerAdvance === '0.00') return null;
  return (
    <div>
      <span>{my.workerAdvanceLabel[lang]}</span>
      <strong>{formatInr(out.workerAdvance)}</strong>
    </div>
  );
}

function MissingBills({ out, lang }: OutProps) {
  const count = out.warnings.filter((key) => key.includes('ESTIMATE_MISSING_BILL')).length;
  if (!count) return null;
  return (
    <InlineAlert tone="warning" role="note">
      <p>
        {count} {ps.missingBill[lang]}
      </p>
    </InlineAlert>
  );
}

export function LedgerSummaryCards({
  ledgerRes,
  hasBudget,
  lang,
}: {
  ledgerRes: EngineResponse<SiteLedgerOutput> | null;
  hasBudget: boolean;
  lang: SiteLanguage;
}) {
  const out = ledgerRes?.ok ? ledgerRes.output : null;
  const hasAdvance = out !== null && out.workerAdvance !== '0.00';
  return (
    <section class={page.stack} aria-label={my.tabSpending[lang]}>
      {ledgerRes && !ledgerRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{ledgerRes.errorMessage}</p>
        </InlineAlert>
      )}
      {out && <MissingBills out={out} lang={lang} />}
      <div class={page.kpis}>
        <div>
          <span class={page.tileHead}>
            <CardIcon name="coins" tone="blue" />
            {my.totalCostLabel[lang]}
          </span>
          <strong>{show(out?.totalCost)}</strong>
        </div>
        <div>
          <span class={page.tileHead}>
            <CardIcon name="circle-check" tone="green" />
            {my.cashPaidLabel[lang]}
          </span>
          <strong>{show(out?.cashPaid)}</strong>
        </div>
        <div>
          <span class={page.tileHead}>
            <CardIcon name="triangle-alert" tone="red" />
            {my.payableLabel[lang]}
          </span>
          <strong data-due="">{show(out?.dueToPay)}</strong>
          {out && out.contractorDue !== '0.00' && (
            <span>
              {ps.contractorDue[lang]} {formatInr(out.contractorDue)}
            </span>
          )}
        </div>
        {out && <AdvanceBox out={out} lang={lang} />}
        {hasBudget && (
          <div>
            <span class={page.tileHead}>
              <CardIcon name="chart-pie" tone="amber" />
              {my.budgetLeftLabel[lang]}
            </span>
            <strong>{show(out?.budgetRemaining)}</strong>
          </div>
        )}
        {out && <PromisedBox out={out} lang={lang} />}
      </div>
      <div>
        <p class={page.muted}>
          {my.labourSplitLabel[lang]}: <strong>{show(out?.labour)}</strong> ·{' '}
          {my.materialSplitLabel[lang]}: <strong>{show(out?.material)}</strong> ·{' '}
          {my.otherSplitLabel[lang]}: <strong>{show(out?.expense)}</strong>
        </p>
      </div>
      {hasAdvance && <p class={page.muted}>{my.workerAdvanceNote[lang]}</p>}
      <p class={page.muted}>{my.wageNotExtraNote[lang]}</p>
    </section>
  );
}
