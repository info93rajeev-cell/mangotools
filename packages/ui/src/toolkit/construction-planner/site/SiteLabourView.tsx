import type { ConstructionProject, SiteManagement, SiteWorker } from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { addOrUpdateWorker } from './labourActions.ts';
import { SiteAttendancePanel } from './SiteAttendancePanel.tsx';
import { SitePaymentsPanel } from './SitePaymentsPanel.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { SiteWeeklyWageSheet } from './SiteWeeklyWageSheet.tsx';
import { SiteWorkerForm } from './SiteWorkerForm.tsx';
import { type EngineResponse, runSiteLedger } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { localTodayIso } from './siteFormat.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';

type LabourSubTab = 'attendance' | 'balances' | 'weekly';

function LabourTabContent({
  subTab,
  editingWorker,
  projectName,
  site,
  selectedDate,
  ledgerRes,
  lang,
  busy,
  setEditingWorker,
  setSelectedDate,
  onUpdateSite,
  onOpenBackup,
  onPrint,
}: {
  subTab: LabourSubTab;
  editingWorker: SiteWorker | 'new' | null;
  projectName: string;
  site: SiteManagement;
  selectedDate: string;
  ledgerRes: EngineResponse<SiteLedgerOutput> | null;
  lang: SiteLanguage;
  busy: boolean;
  setEditingWorker: (w: SiteWorker | 'new' | null) => void;
  setSelectedDate: (d: string) => void;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onOpenBackup: () => void;
  onPrint: () => void;
}) {
  const ledger = ledgerRes?.ok ? ledgerRes.output : null;
  return (
    <>
      {ledgerRes && !ledgerRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{ledgerRes.errorMessage}</p>
        </InlineAlert>
      )}
      {editingWorker && (
        <div class="no-print">
          <SiteWorkerForm
            initial={editingWorker === 'new' ? undefined : editingWorker}
            lang={lang}
            busy={busy}
            onCancel={() => setEditingWorker(null)}
            onSave={(draft) => {
              setEditingWorker(null);
              void onUpdateSite((prev) => addOrUpdateWorker(prev, draft));
            }}
          />
        </div>
      )}
      {!editingWorker && subTab === 'attendance' && (
        <div class="no-print">
          <SiteAttendancePanel
            site={site}
            selectedDate={selectedDate}
            unpricedOvertime={ledger?.unpricedOvertime ?? []}
            lang={lang}
            busy={busy}
            onChangeDate={setSelectedDate}
            onUpdateSite={onUpdateSite}
            onOpenAddWorker={() => setEditingWorker('new')}
          />
        </div>
      )}
      {!editingWorker && subTab === 'balances' && (
        <div class="no-print">
          <SitePaymentsPanel
            site={site}
            summaries={ledger ? ledger.workers : null}
            lang={lang}
            busy={busy}
            onEditWorker={(w) => setEditingWorker(w)}
            onUpdateSite={onUpdateSite}
          />
        </div>
      )}
      {!editingWorker && subTab === 'weekly' && (
        <SiteWeeklyWageSheet
          projectName={projectName}
          site={site}
          selectedDate={selectedDate}
          lang={lang}
          onPrint={onPrint}
        />
      )}
      <div class="no-print">
        <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
      </div>
    </>
  );
}

export function SiteLabourView({
  project,
  lang,
  busy,
  onUpdateSite,
  onOpenBackup,
  onPrint,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onOpenBackup: () => void;
  onPrint: () => void;
}) {
  const site = project.site ?? createEmptySite('owner');
  const [subTab, setSubTab] = useState<LabourSubTab>('attendance');
  const [selectedDate, setSelectedDate] = useState(localTodayIso);
  const [editingWorker, setEditingWorker] = useState<SiteWorker | 'new' | null>(null);
  const [ledgerRes, setLedgerRes] = useState<EngineResponse<SiteLedgerOutput> | null>(null);

  useEffect(() => {
    let alive = true;
    void runSiteLedger(site, undefined, lang).then((res) => {
      if (!alive) return;
      setLedgerRes(res);
    });
    return () => {
      alive = false;
    };
  }, [site, lang]);

  const subTabs: { id: LabourSubTab; label: string }[] = [
    { id: 'attendance', label: lb.tabAttendance[lang] },
    { id: 'balances', label: lb.tabBalances[lang] },
    { id: 'weekly', label: lb.tabWeeklySheet[lang] },
  ];

  return (
    <div class={css.todayWrap}>
      <section class={`${css.stagesSummaryCard} no-print`} aria-labelledby="labour-heading">
        <h2 id="labour-heading" class={css.heroHeading}>
          {lb.labourTitle[lang]}
        </h2>
        <div class={css.unitButtons} role="tablist" aria-label={lb.labourTitle[lang]}>
          {subTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={subTab === item.id}
              class={css.subTabBtn}
              onClick={() => {
                setEditingWorker(null);
                setSubTab(item.id);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>
      <LabourTabContent
        subTab={subTab}
        editingWorker={editingWorker}
        projectName={project.name}
        site={site}
        selectedDate={selectedDate}
        ledgerRes={ledgerRes}
        lang={lang}
        busy={busy}
        setEditingWorker={setEditingWorker}
        setSelectedDate={setSelectedDate}
        onUpdateSite={onUpdateSite}
        onOpenBackup={onOpenBackup}
        onPrint={onPrint}
      />
      <span class="visually-hidden">{s.langToggleLabel[lang]}</span>
    </div>
  );
}
