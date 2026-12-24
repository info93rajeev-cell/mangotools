import { BbsPanel } from './BbsPanel.tsx';
import { CutUpdates } from './CutConfirmation.tsx';
import { DrawingViewer } from './DrawingViewer.tsx';
import { ModelProgressTab } from './model/ModelProgressTab.tsx';
import { RevisionPanel } from './RevisionPanel.tsx';
import { StageNoticeCard } from './StageNoticeCard.tsx';
import { SiteTodayHome } from './site/SiteTodayHome.tsx';
import { SiteWorkspaceTab } from './site/SiteWorkspaceTab.tsx';
import type { PlannerTab, WorkspaceTab } from './types.ts';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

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

function EngineerDrawingStage({
  planner: p,
  scheduleTick,
}: {
  planner: Planner;
  scheduleTick: number;
}) {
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
      openScheduleTick={scheduleTick}
    />
  );
}

function PlannerEngineerTabStage({
  planner: p,
  scheduleTick,
  onOpenSchedule,
  onPrintBbs,
}: {
  planner: Planner;
  scheduleTick: number;
  onOpenSchedule: () => void;
  onPrintBbs: (revisionNumber: number) => void;
}) {
  const revisionKey = `${p.project?.id}-${p.project?.currentRevisionNumber}`;
  if (p.activeTab === 'bbs')
    return (
      <CutUpdates.Provider value={p.updateProject}>
        <BbsPanel
          key={revisionKey}
          project={p.project}
          lang={p.siteLang}
          onOpenDrawingMark={p.openDrawingAt}
          onPrint={onPrintBbs}
          onOpenDrawings={onOpenSchedule}
          onAddPart={() => p.setActiveTab('concrete-rebar')}
        />
      </CutUpdates.Provider>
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
    return <EngineerDrawingStage planner={p} scheduleTick={scheduleTick} />;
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

export function PlannerStage({
  planner: p,
  scheduleTick,
  onOpenSchedule,
  onPrintBbs,
}: {
  planner: Planner;
  scheduleTick: number;
  onOpenSchedule: () => void;
  onPrintBbs: (revisionNumber: number) => void;
}) {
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
  return (
    <PlannerEngineerTabStage
      planner={p}
      scheduleTick={scheduleTick}
      onOpenSchedule={onOpenSchedule}
      onPrintBbs={onPrintBbs}
    />
  );
}
