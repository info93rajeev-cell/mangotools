import type { ConstructionProject, SiteExpense, SiteManagement } from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { addSiteExpense, removeSiteExpense } from './materialsMoneyActions.ts';
import { SiteExpenseForm } from './SiteExpenseForm.tsx';
import { SiteHomePlanPanel } from './SiteHomePlanPanel.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import {
  attendanceCsv,
  downloadSiteCsv,
  expensesCsv,
  materialsCsv,
  siteCsvFileName,
} from './siteCsvExports.ts';
import { type EngineResponse, runSiteLedger } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import {
  EXPENSE_CATEGORY_LABELS,
  siteMaterialsStrings as ms,
  siteMoneyStrings as my,
} from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { floorLabel, stageTemplateById } from './stageStrings.ts';

type MoneySubTab = 'spending' | 'first-budget';

function LedgerSummaryCards({
  ledgerRes,
  hasBudget,
  lang,
}: {
  ledgerRes: EngineResponse<SiteLedgerOutput> | null;
  hasBudget: boolean;
  lang: SiteLanguage;
}) {
  const out = ledgerRes?.ok ? ledgerRes.output : null;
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
          <strong class={css.kpiValue}>{out ? formatInr(out.payable) : '—'}</strong>
        </div>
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
      <p class={css.leadText}>{my.wageNotExtraNote[lang]}</p>
    </section>
  );
}

function ExpensesListCard({
  site,
  confirmDeleteId,
  lang,
  busy,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  site: SiteManagement;
  confirmDeleteId: string | null;
  lang: SiteLanguage;
  busy: boolean;
  onAskDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (id: string) => void;
}) {
  const rows: SiteExpense[] = [...site.expenses].reverse();
  const stageName = (id: string | undefined) => {
    if (!id) return '';
    const st = site.stages.find((x) => x.id === id);
    if (!st) return '';
    const base = st.customName ?? stageTemplateById(st.templateId)?.[lang] ?? st.templateId;
    const fl = floorLabel(st.floor, lang);
    return fl ? `${base} (${fl})` : base;
  };

  return (
    <section class={css.summaryPanel} aria-labelledby="expense-list-heading">
      <h3 id="expense-list-heading" class={css.summaryPanelTitle}>
        {my.expenseHistoryHeading[lang]}
      </h3>
      {rows.length === 0 && <p class={css.leadText}>{my.noExpensesYet[lang]}</p>}
      {rows.map((exp) => {
        const linked = stageName(exp.stageId);
        return (
          <div key={exp.id} class={css.workerRowCard} data-expense-entry={exp.id}>
            <div class={css.paymentLogRow}>
              <div>
                <strong>{EXPENSE_CATEGORY_LABELS[exp.category][lang]}</strong> · {exp.description}
                <p class={css.stageDateLine}>
                  {formatSiteDate(exp.date, lang)} · {formatInr(exp.amount)}
                  {exp.paidAmount
                    ? ` (${lang === 'hi' ? 'दिया' : 'Paid'}: ${formatInr(exp.paidAmount)})`
                    : ''}
                  {linked ? ` · ${linked}` : ''}
                </p>
              </div>
              <Button variant="ghost" disabled={busy} onClick={() => onAskDelete(exp.id)}>
                {ms.deleteEntryBtn[lang]}
              </Button>
            </div>
            {confirmDeleteId === exp.id && (
              <InlineAlert tone="warning" role="alert">
                <p>{ms.confirmDeletePrompt[lang]}</p>
                <div class={css.modeCluster}>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => onConfirmDelete(exp.id)}
                  >
                    {ms.confirmYesBtn[lang]}
                  </Button>
                  <Button variant="ghost" onClick={onCancelDelete}>
                    {ms.cancelBtn[lang]}
                  </Button>
                </div>
              </InlineAlert>
            )}
          </div>
        );
      })}
    </section>
  );
}

function MoneyExportsCard({
  project,
  lang,
  onPrint,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
  onPrint: () => void;
}) {
  return (
    <section class={css.summaryPanel} aria-labelledby="csv-export-heading">
      <h3 id="csv-export-heading" class={css.summaryPanelTitle}>
        {my.exportsHeading[lang]}
      </h3>
      <div class={css.modeCluster}>
        <Button
          variant="secondary"
          icon="download"
          onClick={() =>
            downloadSiteCsv(siteCsvFileName(project.name, 'attendance'), attendanceCsv(project))
          }
        >
          {my.csvAttendanceBtn[lang]}
        </Button>
        <Button
          variant="secondary"
          icon="download"
          onClick={() =>
            downloadSiteCsv(siteCsvFileName(project.name, 'materials'), materialsCsv(project))
          }
        >
          {my.csvMaterialsBtn[lang]}
        </Button>
        <Button
          variant="secondary"
          icon="download"
          onClick={() =>
            downloadSiteCsv(siteCsvFileName(project.name, 'expenses'), expensesCsv(project))
          }
        >
          {my.csvExpensesBtn[lang]}
        </Button>
        <Button variant="secondary" icon="printer" onClick={onPrint}>
          {my.printSummaryBtn[lang]}
        </Button>
      </div>
    </section>
  );
}

export function SiteMoneyView({
  project,
  lang,
  busy,
  onStartPlan,
  onUpdateSite,
  onOpenBackup,
  onPrint,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
  busy: boolean;
  onStartPlan: () => void;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onOpenBackup: () => void;
  onPrint: () => void;
}) {
  const site = project.site ?? createEmptySite('owner');
  const todayIso = localTodayIso();
  const [subTab, setSubTab] = useState<MoneySubTab>('spending');
  const [ledgerRes, setLedgerRes] = useState<EngineResponse<SiteLedgerOutput> | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void runSiteLedger(site, undefined, lang).then((res) => {
      if (alive) setLedgerRes(res);
    });
    return () => {
      alive = false;
    };
  }, [site, lang]);

  return (
    <div class={`${css.todayWrap} no-print`}>
      <section class={css.stagesSummaryCard} aria-labelledby="money-heading">
        <h2 id="money-heading" class={css.heroHeading}>
          {my.moneyTitle[lang]}
        </h2>
        <div class={css.unitButtons} role="tablist" aria-label={my.moneyTitle[lang]}>
          {(['spending', 'first-budget'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subTab === id}
              class={css.subTabBtn}
              onClick={() => setSubTab(id)}
            >
              {id === 'spending' ? my.tabSpending[lang] : my.tabFirstBudget[lang]}
            </button>
          ))}
        </div>
      </section>
      {subTab === 'first-budget' ? (
        <SiteHomePlanPanel plan={site.plan} lang={lang} onStartPlan={onStartPlan} />
      ) : (
        <>
          <LedgerSummaryCards
            ledgerRes={ledgerRes}
            hasBudget={Boolean(site.plan?.totalBudget)}
            lang={lang}
          />
          <SiteExpenseForm
            stages={site.stages}
            todayIso={todayIso}
            lang={lang}
            busy={busy}
            onSave={(entry) => void onUpdateSite((prev) => addSiteExpense(prev, entry))}
          />
          <ExpensesListCard
            site={site}
            confirmDeleteId={confirmDeleteId}
            lang={lang}
            busy={busy}
            onAskDelete={setConfirmDeleteId}
            onCancelDelete={() => setConfirmDeleteId(null)}
            onConfirmDelete={(id) => {
              setConfirmDeleteId(null);
              void onUpdateSite((prev) => removeSiteExpense(prev, id));
            }}
          />
          <MoneyExportsCard project={project} lang={lang} onPrint={onPrint} />
        </>
      )}
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}
