import type { ConstructionProject, SiteManagement, SiteWorker } from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { draftKey, labourDraft } from './entryDrafts.ts';
import { addOrUpdateWorker } from './labourActions.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { SavedNotice, useSay } from './SavedNotice.tsx';
import { SiteAttendancePanel } from './SiteAttendancePanel.tsx';
import { PageHead, PageTabs } from './SitePage.tsx';
import { SitePaymentsPanel } from './SitePaymentsPanel.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { SiteWeeklyWageSheet } from './SiteWeeklyWageSheet.tsx';
import { SiteWorkerForm } from './SiteWorkerForm.tsx';
import { savedLine } from './savedLine.ts';
import { type EngineResponse, runSiteLedger } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { localTodayIso } from './siteFormat.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';

type LabourSubTab = 'attendance' | 'balances' | 'weekly';

function LabourTabContent({
  projectId,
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
}: {
  subTab: LabourSubTab;
  editingWorker: SiteWorker | 'new' | null;
  projectName: string;
  projectId: string;
  site: SiteManagement;
  selectedDate: string;
  ledgerRes: EngineResponse<SiteLedgerOutput> | null;
  lang: SiteLanguage;
  busy: boolean;
  setEditingWorker: (w: SiteWorker | 'new' | null) => void;
  setSelectedDate: (d: string) => void;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onOpenBackup: () => void;
}) {
  const ledger = ledgerRes?.ok ? ledgerRes.output : null;
  const say = useSay();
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
            key={editingWorker === 'new' ? 'new' : editingWorker.id}
            draftId={draftKey(
              projectId,
              'worker',
              editingWorker === 'new' ? undefined : editingWorker.id,
            )}
            initial={editingWorker === 'new' ? undefined : editingWorker}
            hasDays={
              editingWorker !== 'new' &&
              Object.values(site.attendance).some((day) => day[editingWorker.id])
            }
            lang={lang}
            busy={busy}
            onCancel={() => setEditingWorker(null)}
            workers={site.workers}
            onSave={async (draft, another) => {
              await onUpdateSite((prev) => addOrUpdateWorker(prev, draft));
              if (!another) setEditingWorker(null);
              say(savedLine(lang, draft.name.trim()));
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
            projectId={projectId}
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
          lang={lang}
          today={ledger?.workers ?? []}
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
  firstDay,
  onUpdateSite,
  onOpenBackup,
}: {
  /** The day to open, when a forgotten day was chosen on the Today page. */
  firstDay?: string | null | undefined;
  project: ConstructionProject;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onOpenBackup: () => void;
}) {
  const site = project.site ?? createEmptySite('owner');
  const [resume] = useState(() => labourDraft(project.id, site));
  const [subTab, setSubTab] = useState<LabourSubTab>(
    resume.balances && !firstDay ? 'balances' : 'attendance',
  );
  const [selectedDate, setSelectedDate] = useState(() => firstDay ?? localTodayIso());
  const [editingWorker, setEditingWorker] = useState<SiteWorker | 'new' | null>(
    firstDay ? null : resume.editing,
  );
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
    <div class={page.page}>
      <PageHead id="labour-heading" title={lb.labourTitle[lang]} hint={pg.labourHint[lang]} />
      <PageTabs
        label={lb.labourTitle[lang]}
        tabs={subTabs}
        active={subTab}
        onSelect={(id) => {
          const draft = labourDraft(project.id, site).editing;
          setEditingWorker(
            (draft === 'new' ? id === 'attendance' : id === 'balances') ? draft : null,
          );
          setSubTab(id);
        }}
      />
      <SavedNotice lang={lang}>
        <LabourTabContent
          projectId={project.id}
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
        />
      </SavedNotice>
      <span class="visually-hidden">{s.langToggleLabel[lang]}</span>
    </div>
  );
}
