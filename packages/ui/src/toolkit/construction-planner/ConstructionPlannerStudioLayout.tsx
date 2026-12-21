import { createPortal } from 'preact/compat';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { BbsPanel } from './BbsPanel.tsx';
import styles from './constructionPlanner.module.css';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { DrawingMemberWorkspace } from './DrawingMemberWorkspace.tsx';
import { DrawingPackageCard } from './DrawingPackageCard.tsx';
import { DrawingUploadModal } from './DrawingUploadModal.tsx';
import { DrawingViewer } from './DrawingViewer.tsx';
import { ExportImportModal } from './ExportImportModal.tsx';
import { GettingStartedCard } from './GettingStartedCard.tsx';
import { PlannerPrintReports } from './PlannerPrintReports.tsx';
import { ProjectActions } from './ProjectActions.tsx';
import { ProjectOverviewCard } from './ProjectOverviewCard.tsx';
import { ProjectSummaryCard } from './ProjectSummaryCard.tsx';
import { RecentWorkCard } from './RecentWorkCard.tsx';
import { RevisionPanel } from './RevisionPanel.tsx';
import { StageNoticeCard } from './StageNoticeCard.tsx';
import { OwnerSetupWizard } from './site/OwnerSetupWizard.tsx';
import { RoleChooserCard } from './site/RoleChooserCard.tsx';
import { SiteModeBar } from './site/SiteModeBar.tsx';
import { SiteNavigation } from './site/SiteNavigation.tsx';
import { SiteTodayHome } from './site/SiteTodayHome.tsx';
import { SiteWorkspaceTab } from './site/SiteWorkspaceTab.tsx';
import siteCss from './site/sitePlanner.module.css';
import { TabNavigation } from './TabNavigation.tsx';
import type { PlannerTab, WorkspaceTab } from './types.ts';
import { useConstructionPlanner } from './useConstructionPlanner.ts';
import { WorkflowRoadmap } from './WorkflowRoadmap.tsx';

export interface ConstructionPlannerStudioLayoutProps {
  notify?: (msg: string) => void;
}

type Planner = ReturnType<typeof useConstructionPlanner>;

interface HeaderActionsProps {
  saveStatus: 'saved' | 'saving' | 'error' | 'unavailable';
  onLoadSample: () => void;
  onPrint: () => void;
  onOpenExport: () => void;
}

function asEngineerTab(tab: WorkspaceTab): PlannerTab {
  if (
    tab === 'setup' ||
    tab === 'drawings' ||
    tab === 'concrete-rebar' ||
    tab === 'bbs' ||
    tab === 'revisions'
  ) {
    return tab;
  }
  return 'setup';
}

function HeaderBadgesActions({
  saveStatus: _saveStatus,
  onLoadSample,
  onPrint,
  onOpenExport,
}: HeaderActionsProps) {
  return (
    <div class={styles.headerActionsCluster}>
      <span class={styles.devicePrivacyBadge} title="Runs locally in your browser">
        <Icon name="lock" />
        <span>{t.runsOnDevice}</span>
      </span>
      <button
        type="button"
        class={styles.headerBtnSample}
        onClick={onLoadSample}
        title="Load residential + office sample project"
      >
        <Icon name="folder-open" />
        <span>{t.sampleProject}</span>
      </button>
      <button
        type="button"
        class={styles.headerBtnPrint}
        onClick={onPrint}
        title="Print or export PDF summary"
      >
        <Icon name="printer" />
        <span>{t.printSavePdf}</span>
      </button>
      <button
        type="button"
        class={styles.headerBtnShare}
        onClick={onOpenExport}
        title={t.backupHint}
      >
        <Icon name="share-2" />
        <span>{t.share}</span>
      </button>
    </div>
  );
}

function useHeaderBadgesSlot(): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const badges = document.querySelector('.tool-header .header-badges');
    if (!badges) return;
    const container = document.createElement('div');
    container.className = styles.headerSlotWrap;
    badges.append(container);
    setSlot(container);
    return () => {
      container.remove();
    };
  }, []);
  return slot;
}

export function ConstructionPlannerStudioLayout({ notify }: ConstructionPlannerStudioLayoutProps) {
  const p = useConstructionPlanner(notify);
  const headerSlot = useHeaderBadgesSlot();
  const navigation = useTabNavigation(p.activeTab);
  const hasSiteNav = Boolean(p.project) && !p.wizardOpen;
  const actionsProps: HeaderActionsProps = {
    saveStatus: p.saveStatus,
    onLoadSample: p.loadSample,
    onPrint: p.handlePrint,
    onOpenExport: () => p.setIsExportModalOpen(true),
  };

  return (
    <div
      class={`${styles.plannerContainer} ${hasSiteNav ? siteCss.hasMobileNav : ''}`}
      data-planner-root=""
    >
      {headerSlot ? (
        createPortal(<HeaderBadgesActions {...actionsProps} />, headerSlot)
      ) : (
        <div class={styles.headerFallbackActions}>
          <HeaderBadgesActions {...actionsProps} />
        </div>
      )}
      <StorageWarningBanner planner={p} />
      <div class="no-print" ref={navigation} style={{ scrollMarginTop: '80px' }}>
        <PlannerNavRegion planner={p} />
      </div>
      <PlannerBodyRegion planner={p} />
      {hasSiteNav && (
        <SiteNavigation
          role={p.siteRole}
          activeTab={p.activeTab}
          lang={p.siteLang}
          onSelectTab={p.setActiveTab}
          placement="bottom"
        />
      )}
      <PlannerOverlays planner={p} notify={notify} />
    </div>
  );
}

function StorageWarningBanner({ planner: p }: { planner: Planner }) {
  if (p.isStorageAvailable) return null;
  return (
    <div class={`${styles.storageAlertBanner} no-print`} role="alert">
      <span class={styles.alertIcon}>
        <Icon name="triangle-alert" />
      </span>
      <p class={styles.alertText}>{t.storageUnavailableWarning}</p>
      <Button variant="secondary" icon="download" onClick={() => p.setIsExportModalOpen(true)}>
        Export Project Backup
      </Button>
    </div>
  );
}

function PlannerNavRegion({ planner: p }: { planner: Planner }) {
  return (
    <>
      <ProjectActions planner={p} showEmptyCard={false} />
      {p.project && !p.wizardOpen && (
        <SiteModeBar
          role={p.siteRole}
          lang={p.siteLang}
          busy={p.isProjectChanging}
          onChangeLang={p.setSiteLang}
          onSwitchRole={p.switchSiteRole}
        />
      )}
      {!p.project && !p.wizardOpen && (
        <TabNavigation activeTab={asEngineerTab(p.activeTab)} onSelectTab={p.setActiveTab} />
      )}
      {p.project && !p.wizardOpen && (
        <SiteNavigation
          role={p.siteRole}
          activeTab={p.activeTab}
          lang={p.siteLang}
          onSelectTab={p.setActiveTab}
          placement="top"
        />
      )}
    </>
  );
}

function PlannerBodyRegion({ planner: p }: { planner: Planner }) {
  if (p.wizardOpen) {
    return (
      <OwnerSetupWizard
        lang={p.siteLang}
        busy={p.isProjectChanging}
        initialName={p.project?.name ?? ''}
        onCancel={() => p.setWizardOpen(false)}
        onComplete={p.completeOwnerSetup}
      />
    );
  }
  if (!p.project) {
    return (
      <RoleChooserCard
        lang={p.siteLang}
        busy={p.isProjectChanging}
        storageAvailable={p.isStorageAvailable}
        onChangeLang={p.setSiteLang}
        onChooseOwner={() => p.setWizardOpen(true)}
        onChooseEngineer={() => void p.createProject()}
        onOpenBackup={() => p.setIsExportModalOpen(true)}
      />
    );
  }
  if (p.activeTab === 'setup') return <EngineerSetupView planner={p} />;
  return <PlannerStage planner={p} />;
}

function PlannerOverlays({
  planner: p,
  notify,
}: {
  planner: Planner;
  notify?: (m: string) => void;
}) {
  return (
    <>
      <DrawingMemberWorkspace planner={p} />
      <ExportImportModal
        isOpen={p.isExportModalOpen}
        onClose={() => p.setIsExportModalOpen(false)}
        project={p.project}
        onProjectImported={async (result) => {
          await p.restore(result);
          notify?.(t.importSuccessMsg);
        }}
        onExportProject={p.exportProjectFile}
        onExported={() => p.bumpBackupNotice()}
        existingProjectIds={p.projects.map((project) => project.id)}
      />
      <DrawingUploadModal
        key={`${p.isUploadModalOpen}-${p.uploadSheet?.id ?? 'new'}`}
        existingSheet={p.uploadSheet}
        isOpen={p.isUploadModalOpen}
        onClose={() => p.setIsUploadModalOpen(false)}
        onAddSheets={p.addSheets}
      />
      <PlannerPrintReports planner={p} />
    </>
  );
}

function EngineerSetupView({ planner: p }: { planner: Planner }) {
  return (
    <div class={`${styles.tabContentGrid} no-print`}>
      <div class={styles.topCardsRow}>
        {p.project && (
          <fieldset
            disabled={p.isProjectChanging}
            style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
          >
            <ProjectOverviewCard overview={p.overview} onChangeField={p.setOverviewField} />
          </fieldset>
        )}
        <DrawingPackageCard
          sheets={p.sheets}
          onOpenUpload={p.openDrawingUpload}
          onViewCategory={() => p.setActiveTab('drawings')}
        />
        <ProjectSummaryCard
          metrics={p.metrics}
          sitePortion={p.overview.sitePortion}
          onChangePortion={(val) => p.setOverviewField('sitePortion', val)}
        />
      </div>
      <div class={styles.middleRow}>
        <WorkflowRoadmap onStepClick={p.setActiveTab} />
      </div>
      <div class={styles.bottomCardsRow}>
        <RecentWorkCard items={p.recentWork} onOpenItem={() => p.setActiveTab('concrete-rebar')} />
        <GettingStartedCard
          sitePortion={p.overview.sitePortion}
          onChangePortion={(val) => p.setOverviewField('sitePortion', val)}
          onAttachDrawings={p.openDrawingUpload}
          onSelectMemberType={p.chooseMemberType}
        />
      </div>
    </div>
  );
}

function useTabNavigation(tab: string) {
  const navigation = useRef<HTMLDivElement>(null);
  const previous = useRef(tab);
  useLayoutEffect(() => {
    if (previous.current !== tab) navigation.current?.scrollIntoView({ block: 'start' });
    previous.current = tab;
  }, [tab]);
  return navigation;
}

function PlannerStage({ planner: p }: { planner: Planner }) {
  if (p.activeTab === 'today' && p.project) {
    return (
      <SiteTodayHome
        key={`${p.project.id}-${p.backupNoticeTick}`}
        project={p.project}
        lang={p.siteLang}
        onOpenTab={p.setActiveTab}
        onStartPlan={() => p.setWizardOpen(true)}
        onOpenBackup={() => p.setIsExportModalOpen(true)}
      />
    );
  }
  if (
    (p.activeTab === 'work' ||
      p.activeTab === 'labour' ||
      p.activeTab === 'materials' ||
      p.activeTab === 'money') &&
    p.project
  ) {
    return (
      <SiteWorkspaceTab
        tab={p.activeTab}
        project={p.project}
        lang={p.siteLang}
        busy={p.isProjectChanging}
        onOpenTab={p.setActiveTab}
        onStartPlan={() => p.setWizardOpen(true)}
        onOpenBackup={() => p.setIsExportModalOpen(true)}
        onPrint={p.handlePrint}
        onUpdateSite={p.updateSite}
      />
    );
  }
  const revisionKey = `${p.project?.id}-${p.project?.currentRevisionNumber}`;
  if (p.activeTab === 'bbs') return <BbsPanel key={revisionKey} project={p.project} />;
  if (p.activeTab === 'revisions') return <RevisionPanel key={revisionKey} project={p.project} />;
  if (p.activeTab === 'concrete-rebar') return null;
  if (p.activeTab === 'drawings' || p.activeTab === 'site-drawings')
    return (
      <DrawingViewer
        project={p.project}
        store={p.store}
        onAttach={p.openDrawingUpload}
        onReattach={p.reattachDrawing}
      />
    );
  return (
    <div class="no-print">
      <StageNoticeCard
        activeTab={asEngineerTab(p.activeTab)}
        onReturnToSetup={() => p.setActiveTab('setup')}
      />
    </div>
  );
}
