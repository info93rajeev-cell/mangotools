import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { ContractPanel } from './ContractPanel.tsx';
import { ExpenseTable } from './ExpenseTable.tsx';
import { ExtraPanel } from './ExtraPanel.tsx';
import { addSiteExpense, removeSiteExpense } from './materialsMoneyActions.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { paymentStrings as ps } from './paymentStrings.ts';
import { paymentsCsv } from './paymentsCsv.ts';
import { SiteExpenseForm } from './SiteExpenseForm.tsx';
import { SiteHomePlanPanel } from './SiteHomePlanPanel.tsx';
import { LedgerSummaryCards } from './SiteMoneySummary.tsx';
import { PageHead, PageTabs, useWideScreen } from './SitePage.tsx';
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
import { localTodayIso } from './siteFormat.ts';
import { siteMoneyStrings as my } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

type MoneySubTab = 'spending' | 'contract' | 'extra' | 'first-budget';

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
    <section class={page.card} aria-labelledby="csv-export-heading">
      <h3 id="csv-export-heading">{my.exportsHeading[lang]}</h3>
      <div class={page.actions}>
        <Button
          size="sm"
          icon="download"
          onClick={() =>
            downloadSiteCsv(siteCsvFileName(project.name, 'attendance'), attendanceCsv(project))
          }
        >
          {my.csvAttendanceBtn[lang]}
        </Button>
        <Button
          size="sm"
          icon="download"
          onClick={() =>
            downloadSiteCsv(siteCsvFileName(project.name, 'materials'), materialsCsv(project))
          }
        >
          {my.csvMaterialsBtn[lang]}
        </Button>
        <Button
          size="sm"
          icon="download"
          onClick={() =>
            downloadSiteCsv(siteCsvFileName(project.name, 'expenses'), expensesCsv(project))
          }
        >
          {my.csvExpensesBtn[lang]}
        </Button>
        <Button
          size="sm"
          icon="download"
          onClick={() =>
            downloadSiteCsv(siteCsvFileName(project.name, 'payments'), paymentsCsv(project))
          }
        >
          {ps.paymentsCsv[lang]}
        </Button>
        <Button size="sm" icon="printer" onClick={onPrint}>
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
  const wide = useWideScreen();
  const [formOpen, setFormOpen] = useState(false);
  const [subTab, setSubTab] = useState<MoneySubTab>('spending');
  const [ledgerRes, setLedgerRes] = useState<EngineResponse<SiteLedgerOutput> | null>(null);

  useEffect(() => {
    let alive = true;
    void runSiteLedger(site, undefined, lang).then((res) => {
      if (alive) setLedgerRes(res);
    });
    return () => {
      alive = false;
    };
  }, [site, lang]);

  const shared = { project, site, lang, busy, onUpdateSite };
  /** On a phone the open form comes first, with nothing above it. */
  const typing = !wide && formOpen;
  const openForm = () => {
    setSubTab('spending');
    setFormOpen(true);
  };
  return (
    <div class={`${page.page} no-print`}>
      <PageHead id="money-heading" title={my.moneyTitle[lang]} hint={pg.moneyHint[lang]}>
        {!wide && (
          <Button variant="primary" icon="plus" onClick={openForm}>
            {pg.addExpense[lang]}
          </Button>
        )}
      </PageHead>
      {!typing && (
        <PageTabs
          label={my.moneyTitle[lang]}
          active={subTab}
          onSelect={setSubTab}
          tabs={[
            { id: 'spending', label: my.tabSpending[lang] },
            { id: 'contract', label: pg.tabContract[lang] },
            { id: 'extra', label: pg.tabExtra[lang] },
            { id: 'first-budget', label: my.tabFirstBudget[lang] },
          ]}
        />
      )}
      {subTab === 'contract' && <ContractPanel {...shared} />}
      {subTab === 'extra' && <ExtraPanel {...shared} />}
      {subTab === 'first-budget' && (
        <SiteHomePlanPanel plan={site.plan} lang={lang} onStartPlan={onStartPlan} />
      )}
      {subTab === 'spending' && (
        <>
          {!typing && (
            <LedgerSummaryCards
              ledgerRes={ledgerRes}
              hasBudget={Boolean(site.plan?.totalBudget)}
              lang={lang}
            />
          )}
          <div class={page.split} data-form={wide || undefined}>
            {(wide || formOpen) && (
              <SiteExpenseForm
                stages={site.stages}
                todayIso={localTodayIso()}
                lang={lang}
                busy={busy}
                onClose={wide ? undefined : () => setFormOpen(false)}
                onSave={async (entry) => {
                  await onUpdateSite((prev) => addSiteExpense(prev, entry));
                  if (!wide) setFormOpen(false);
                }}
              />
            )}
            <div class={page.stack}>
              <ExpenseTable
                site={site}
                lang={lang}
                busy={busy}
                onUpdateSite={onUpdateSite}
                onRemove={(id) => void onUpdateSite((prev) => removeSiteExpense(prev, id))}
              />
              <MoneyExportsCard project={project} lang={lang} onPrint={onPrint} />
            </div>
          </div>
        </>
      )}
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}
