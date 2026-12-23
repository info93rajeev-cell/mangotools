import type { SiteRole } from '@mangotools/runtime';
import { useLayoutEffect, useRef } from 'preact/hooks';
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
import { ModelProgressTab } from './model/ModelProgressTab.tsx';
import { PlannerPrintReports } from './PlannerPrintReports.tsx';
import { ProjectOverviewCard } from './ProjectOverviewCard.tsx';
import { ProjectSummaryCard } from './ProjectSummaryCard.tsx';
import { RecentWorkCard } from './RecentWorkCard.tsx';
import { RevisionPanel } from './RevisionPanel.tsx';
import { StageNoticeCard } from './StageNoticeCard.tsx';
import { DeleteProjectModal } from './site/DeleteProjectModal.tsx';
import { OwnerSetupWizard } from './site/OwnerSetupWizard.tsx';
import { storeysFromOverview } from './site/ownerProject.ts';
import { buildProjectMenuTools, PlannerSiteNav } from './site/PlannerSiteNav.tsx';
import { projectStrings as pt } from './site/projectStrings.ts';
import { RoleChooserCard } from './site/RoleChooserCard.tsx';
import { SiteNavigation } from './site/SiteNavigation.tsx';
import { SiteTodayHome } from './site/SiteTodayHome.tsx';
import { SiteWorkspaceTab } from './site/SiteWorkspaceTab.tsx';
import siteCss from './site/sitePlanner.module.css';
import { RoleTourHost, useRoleTour } from './tour/useRoleTour.tsx';
import type { PlannerTab, WorkspaceTab } from './types.ts';
import { useConstructionPlanner } from './useConstructionPlanner.ts';
import { WorkflowRoadmap } from './WorkflowRoadmap.tsx';

export interface ConstructionPlannerStudioLayoutProps {
  notify?: (msg: string) => void;
}

type Planner = ReturnType<typeof useConstructionPlanner>;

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

export function ConstructionPlannerStudioLayout({ notify }: ConstructionPlannerStudioLayoutProps) {
  const p = useConstructionPlanner(notify);
  const navigation = useTabNavigation(p.activeTab);
  const hasSiteNav = Boolean(p.project) && !p.wizardOpen;
  const isOwnerView = Boolean(p.project) && p.siteRole === 'owner' && !p.wizardOpen;
  const tour = useRoleTour();
  const projectTools = {
    ...buildProjectMenuTools(p),
    onShowTour: () => tour.show(p.project ? p.siteRole : 'owner'),
  };
  const switchRole = (role: SiteRole) => {
    p.switchSiteRole(role);
    tour.showOnce(role);
  };
  const siteMode = isOwnerView ? 'owner' : p.project ? 'engineer' : 'start';

  return (
    <div
      class={`${styles.plannerContainer} ${hasSiteNav ? siteCss.hasMobileNav : ''}`}
      data-planner-root=""
      data-site-mode={siteMode}
    >
      <StorageWarningBanner planner={p} />
      <div class="no-print" ref={navigation} style={{ scrollMarginTop: '80px' }}>
        <PlannerSiteNav
          planner={p}
          isOwnerView={isOwnerView}
          projectTools={projectTools}
          onSwitchRole={switchRole}
        />
      </div>
      <PlannerBodyRegion planner={p} onRoleChosen={tour.showOnce} />
      {hasSiteNav && (
        <SiteNavigation
          role={p.siteRole}
          activeTab={p.activeTab}
          lang={p.siteLang}
          menuTools={projectTools}
          onSwitchRole={switchRole}
          onSelectTab={p.setActiveTab}
          placement="bottom"
        />
      )}
      <PlannerOverlays planner={p} notify={notify} />
      <RoleTourHost tour={tour} lang={p.siteLang} />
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

/** The name the app gave by itself is not an answer to "what shall we call it?". */
const ownName = (name: string | undefined) => (name && name !== t.newProjectName ? name : '');

function PlannerBodyRegion({
  planner: p,
  onRoleChosen,
}: {
  planner: Planner;
  onRoleChosen: (role: SiteRole) => void;
}) {
  if (p.wizardOpen) {
    const editingExisting = p.wizardMode === 'edit' && Boolean(p.project);
    return (
      <OwnerSetupWizard
        key={`${p.wizardMode}-${p.project?.id ?? 'new'}`}
        lang={p.siteLang}
        busy={p.isProjectChanging}
        initialName={editingExisting ? ownName(p.project?.name) : ''}
        initialPlan={editingExisting ? p.project?.site?.plan : undefined}
        initialStoreys={
          (editingExisting && storeysFromOverview(p.project?.overview?.floors)) || undefined
        }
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
        onChooseOwner={() => {
          p.openWizard('create');
          onRoleChosen('owner');
        }}
        onChooseEngineer={() => {
          void p.createProject();
          onRoleChosen('engineer');
        }}
        onOpenBackup={() => p.setIsExportModalOpen(true)}
        onOpenSample={() => {
          void p.loadSample('owner');
          onRoleChosen('owner');
        }}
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
        lang={p.siteLang}
        onProjectImported={async (result) => {
          await p.restore(result);
          notify?.(pt.imported[p.siteLang]);
        }}
        onExportProject={p.exportProjectFile}
        onExported={() => p.bumpBackupNotice()}
        existingProjectIds={p.projects.map((project) => project.id)}
        onReadStored={(id) => p.store.getProject(id)}
      />
      {p.deleteAsked && p.project && (
        <DeleteProjectModal
          name={p.project.name}
          lang={p.siteLang}
          busy={p.isProjectChanging}
          onBackup={() => {
            p.setDeleteAsked(false);
            p.setIsExportModalOpen(true);
          }}
          onDelete={() => {
            p.setDeleteAsked(false);
            void p.deleteProject(p.project?.id ?? '');
          }}
          onClose={() => p.setDeleteAsked(false)}
        />
      )}
      <DrawingUploadModal
        key={`${p.isUploadModalOpen}-${p.uploadSheet?.id ?? 'new'}`}
        existingSheet={p.uploadSheet}
        isOpen={p.isUploadModalOpen}
        simple={p.siteRole === 'owner'}
        lang={p.siteLang}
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
            <ProjectOverviewCard
              overview={p.overview}
              lang={p.siteLang}
              onChangeField={p.setOverviewField}
            />
          </fieldset>
        )}
        <DrawingPackageCard
          sheets={p.sheets}
          lang={p.siteLang}
          onOpenUpload={p.openDrawingUpload}
          onViewCategory={() => p.setActiveTab('drawings')}
          onOpenDrawings={() => p.setActiveTab('drawings')}
        />
        <ProjectSummaryCard
          metrics={p.metrics}
          sitePortion={p.overview.sitePortion}
          lang={p.siteLang}
          onChangePortion={(val) => p.setOverviewField('sitePortion', val)}
        />
      </div>
      <div class={styles.middleRow}>
        <WorkflowRoadmap lang={p.siteLang} onStepClick={p.setActiveTab} />
      </div>
      <div class={styles.bottomCardsRow}>
        <RecentWorkCard
          items={p.recentWork}
          lang={p.siteLang}
          onOpenItem={() => p.setActiveTab('concrete-rebar')}
        />
        <GettingStartedCard
          sitePortion={p.overview.sitePortion}
          lang={p.siteLang}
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

function EngineerDrawingStage({ planner: p }: { planner: Planner }) {
  return (
    <DrawingViewer
      project={p.project}
      store={p.store}
      mode="workspace"
      lang={p.siteLang}
      focusedDrawing={p.focusedDrawing}
      onClearFocusedDrawing={() => p.setFocusedDrawing(null)}
      onAttach={p.openDrawingUpload}
      onReattach={p.reattachDrawing}
      onUpdateProject={p.updateProject}
      onEditMember={p.openEditMember}
      onViewBbs={() => p.setActiveTab('bbs')}
      onStartNewMember={p.startNewMemberFromDrawing}
    />
  );
}

function PlannerStage({ planner: p }: { planner: Planner }) {
  if (p.activeTab === 'today' && p.project) {
    return (
      <SiteTodayHome
        key={`${p.project.id}-${p.backupNoticeTick}`}
        project={p.project}
        lang={p.siteLang}
        onOpenTab={p.setActiveTab}
        onStartPlan={() => p.openWizard('edit')}
        onOpenBackup={() => p.setIsExportModalOpen(true)}
        busy={p.isProjectChanging}
        onMarkDay={p.openAttendanceDay}
        onUpdateSite={p.updateSite}
      />
    );
  }
  if (p.activeTab === 'model-3d' && p.project) {
    return (
      <ModelProgressTab
        project={p.project}
        lang={p.siteLang}
        role={p.siteRole}
        busy={p.isProjectChanging}
        onUpdateProject={p.updateProject}
        onOpenDrawings={() => p.setActiveTab('drawings')}
        onOpenWork={() => p.setActiveTab('work')}
        onOpenSample={() => void p.loadSample('owner')}
      />
    );
  }
  const siteTab =
    p.activeTab === 'work' ||
    p.activeTab === 'labour' ||
    p.activeTab === 'materials' ||
    p.activeTab === 'money'
      ? p.activeTab
      : null;
  if (siteTab && p.project) {
    return (
      <SiteWorkspaceTab
        tab={siteTab}
        attendanceDay={p.attendanceDay}
        project={p.project}
        lang={p.siteLang}
        busy={p.isProjectChanging}
        onOpenTab={p.setActiveTab}
        onStartPlan={() => p.openWizard('edit')}
        onOpenBackup={() => p.setIsExportModalOpen(true)}
        onPrint={() => p.printOnly('site')}
        onUpdateSite={p.updateSite}
        onUpdateProject={p.updateProject}
        onOpenDrawingAt={p.openDrawingAt}
      />
    );
  }
  return <PlannerEngineerTabStage planner={p} />;
}

function PlannerEngineerTabStage({ planner: p }: { planner: Planner }) {
  const revisionKey = `${p.project?.id}-${p.project?.currentRevisionNumber}`;
  if (p.activeTab === 'bbs')
    return (
      <BbsPanel
        key={revisionKey}
        project={p.project}
        lang={p.siteLang}
        onOpenDrawingMark={p.openDrawingAt}
        onPrint={() => p.printOnly('bbs')}
        onOpenDrawings={() => p.setActiveTab('drawings')}
        onAddPart={() => p.setActiveTab('concrete-rebar')}
      />
    );
  if (p.activeTab === 'revisions')
    return (
      <RevisionPanel
        key={revisionKey}
        project={p.project}
        lang={p.siteLang}
        reportSections={p.reportSections}
        onToggleReportSection={p.toggleReportSection}
        onPrint={p.handlePrint}
      />
    );
  if (p.activeTab === 'concrete-rebar') return null;
  if (p.activeTab === 'drawings' || p.activeTab === 'site-drawings')
    return <EngineerDrawingStage planner={p} />;
  return (
    <div class="no-print">
      <StageNoticeCard
        activeTab={asEngineerTab(p.activeTab)}
        lang={p.siteLang}
        onReturnToSetup={() => p.setActiveTab('setup')}
      />
    </div>
  );
}
