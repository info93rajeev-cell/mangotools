import type { SiteRole } from '@mangotools/runtime';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { PlannerStage } from './ConstructionPlannerStage.tsx';
import styles from './constructionPlanner.module.css';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { DrawingMemberWorkspace } from './DrawingMemberWorkspace.tsx';
import { DrawingPackageCard } from './DrawingPackageCard.tsx';
import { DrawingUploadModal } from './DrawingUploadModal.tsx';
import { ExportImportModal } from './ExportImportModal.tsx';
import { GettingStartedCard } from './GettingStartedCard.tsx';
import { PlannerPrintReports } from './PlannerPrintReports.tsx';
import { ProjectOverviewCard } from './ProjectOverviewCard.tsx';
import { ProjectSummaryCard } from './ProjectSummaryCard.tsx';
import { RecentWorkCard } from './RecentWorkCard.tsx';
import { DeleteProjectQuestion } from './site/DeleteProjectModal.tsx';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import { OwnerSetupWizard } from './site/OwnerSetupWizard.tsx';
import { storeysFromOverview } from './site/ownerProject.ts';
import { buildProjectMenuTools, PlannerSiteNav } from './site/PlannerSiteNav.tsx';
import { projectStrings as pt } from './site/projectStrings.ts';
import { RoleChooserCard } from './site/RoleChooserCard.tsx';
import { SiteNavigation } from './site/SiteNavigation.tsx';
import siteCss from './site/sitePlanner.module.css';
import { RoleTourHost, useRoleTour } from './tour/useRoleTour.tsx';
import { useConstructionPlanner } from './useConstructionPlanner.ts';
import { WorkflowRoadmap } from './WorkflowRoadmap.tsx';

export interface ConstructionPlannerStudioLayoutProps {
  notify?: (msg: string) => void;
}

type Planner = ReturnType<typeof useConstructionPlanner>;

export function ConstructionPlannerStudioLayout({ notify }: ConstructionPlannerStudioLayoutProps) {
  const p = useConstructionPlanner(notify);
  const navigation = useTabNavigation(p.activeTab);
  const hasSiteNav = Boolean(p.project) && !p.wizardOpen;
  const isOwnerView = Boolean(p.project) && p.siteRole === 'owner' && !p.wizardOpen;
  const tour = useRoleTour();
  const [scheduleTick, setScheduleTick] = useState(0);
  // Only the button opens the table. Coming back to Drawings later leaves it as it was.
  useEffect(() => {
    if (p.activeTab !== 'drawings') setScheduleTick(0);
  }, [p.activeTab]);
  const openDrawingSchedule = () => {
    setScheduleTick((n) => n + 1);
    p.setActiveTab('drawings');
  };
  const projectTools = {
    ...buildProjectMenuTools(p),
    onShowTour: () => tour.show(p.project ? p.siteRole : 'owner'),
  };
  const [printRevision, setPrintRevision] = useState<number | undefined>(undefined);
  const printBbsRevision = (rev: number) => {
    setPrintRevision(rev);
    p.printOnly('bbs');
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
      <PlannerBodyRegion
        planner={p}
        onRoleChosen={tour.showOnce}
        scheduleTick={scheduleTick}
        onOpenSchedule={openDrawingSchedule}
        onPrintBbs={printBbsRevision}
      />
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
      <PlannerOverlays planner={p} notify={notify} printRevision={printRevision} />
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
  scheduleTick,
  onOpenSchedule,
  onPrintBbs,
}: {
  planner: Planner;
  onRoleChosen: (role: SiteRole) => void;
  scheduleTick: number;
  onOpenSchedule: () => void;
  onPrintBbs: (revisionNumber: number) => void;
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
  return (
    <PlannerStage
      planner={p}
      scheduleTick={scheduleTick}
      onOpenSchedule={onOpenSchedule}
      onPrintBbs={onPrintBbs}
    />
  );
}

function PlannerOverlays({
  planner: p,
  notify,
  printRevision,
}: {
  planner: Planner;
  notify?: (m: string) => void;
  printRevision?: number;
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
      <DeleteProjectQuestion planner={p} />
      <DrawingUploadModal
        key={`${p.isUploadModalOpen}-${p.uploadSheet?.id ?? 'new'}`}
        existingSheet={p.uploadSheet}
        isOpen={p.isUploadModalOpen}
        simple={p.siteRole === 'owner'}
        lang={p.siteLang}
        onClose={() => p.setIsUploadModalOpen(false)}
        onAddSheets={p.addSheets}
      />
      <PlannerPrintReports planner={p} printRevision={printRevision} />
    </>
  );
}

function EngineerSetupView({ planner: p }: { planner: Planner }) {
  return (
    <div class={`${styles.tabContentGrid} no-print`}>
      <h2 class={styles.tabTitle}>{engineerText(es.mobileProject, p.siteLang)}</h2>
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
