import { InlineAlert } from '../../../primitives/feedback.tsx';
import page from './ownerPage.module.css';
import type { EngineResponse } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { formatInr } from './siteFormat.ts';
import { siteMoneyStrings as my } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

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
      <div class={page.kpis}>
        <div>
          <span>{my.totalCostLabel[lang]}</span>
          <strong>{out ? formatInr(out.totalCost) : '—'}</strong>
        </div>
        <div>
          <span>{my.cashPaidLabel[lang]}</span>
          <strong>{out ? formatInr(out.cashPaid) : '—'}</strong>
        </div>
        <div>
          <span>{my.payableLabel[lang]}</span>
          <strong>{out ? formatInr(out.dueToPay) : '—'}</strong>
        </div>
        {hasAdvance && (
          <div>
            <span>{my.workerAdvanceLabel[lang]}</span>
            <strong>{formatInr(out.workerAdvance)}</strong>
          </div>
        )}
        {hasBudget && (
          <div>
            <span>{my.budgetLeftLabel[lang]}</span>
            <strong>{out?.budgetRemaining ? formatInr(out.budgetRemaining) : '—'}</strong>
          </div>
        )}
      </div>
      <div>
        <p class={page.muted}>
          {my.labourSplitLabel[lang]}: <strong>{out ? formatInr(out.labour) : '—'}</strong> ·{' '}
          {my.materialSplitLabel[lang]}: <strong>{out ? formatInr(out.material) : '—'}</strong> ·{' '}
          {my.otherSplitLabel[lang]}: <strong>{out ? formatInr(out.expense) : '—'}</strong>
        </p>
      </div>
      {hasAdvance && <p class={page.muted}>{my.workerAdvanceNote[lang]}</p>}
      <p class={page.muted}>{my.wageNotExtraNote[lang]}</p>
    </section>
  );
}
