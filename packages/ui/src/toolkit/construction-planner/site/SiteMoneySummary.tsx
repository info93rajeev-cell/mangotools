import { InlineAlert } from '../../../primitives/feedback.tsx';
import type { EngineResponse } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { formatInr } from './siteFormat.ts';
import { siteMoneyStrings as my } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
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
    <section class={css.summaryPanel} aria-labelledby="money-summary-heading">
      <h3 id="money-summary-heading" class={css.summaryPanelTitle}>
        {my.tabSpending[lang]}
      </h3>
      {ledgerRes && !ledgerRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{ledgerRes.errorMessage}</p>
        </InlineAlert>
      )}
      <div class={css.kpiGrid}>
        <div class={css.kpiCard}>
          <span class={css.kpiLabel}>{my.totalCostLabel[lang]}</span>
          <strong class={css.kpiValue}>{out ? formatInr(out.totalCost) : '—'}</strong>
        </div>
        <div class={css.kpiCard}>
          <span class={css.kpiLabel}>{my.cashPaidLabel[lang]}</span>
          <strong class={css.kpiValue}>{out ? formatInr(out.cashPaid) : '—'}</strong>
        </div>
        <div class={css.kpiCard}>
          <span class={css.kpiLabel}>{my.payableLabel[lang]}</span>
          <strong class={css.kpiValue}>{out ? formatInr(out.dueToPay) : '—'}</strong>
        </div>
        {hasAdvance && (
          <div class={css.kpiCard}>
            <span class={css.kpiLabel}>{my.workerAdvanceLabel[lang]}</span>
            <strong class={css.kpiValue}>{formatInr(out.workerAdvance)}</strong>
          </div>
        )}
        {hasBudget && (
          <div class={css.kpiCard}>
            <span class={css.kpiLabel}>{my.budgetLeftLabel[lang]}</span>
            <strong class={css.kpiValue}>
              {out?.budgetRemaining ? formatInr(out.budgetRemaining) : '—'}
            </strong>
          </div>
        )}
      </div>
      <div class={css.workerRowCard}>
        <p class={css.stageDateLine}>
          {my.labourSplitLabel[lang]}: <strong>{out ? formatInr(out.labour) : '—'}</strong> ·{' '}
          {my.materialSplitLabel[lang]}: <strong>{out ? formatInr(out.material) : '—'}</strong> ·{' '}
          {my.otherSplitLabel[lang]}: <strong>{out ? formatInr(out.expense) : '—'}</strong>
        </p>
      </div>
      {hasAdvance && <p class={css.leadText}>{my.workerAdvanceNote[lang]}</p>}
      <p class={css.leadText}>{my.wageNotExtraNote[lang]}</p>
    </section>
  );
}
