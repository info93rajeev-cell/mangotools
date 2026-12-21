import type { SiteRole } from '@mangotools/runtime';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { ProjectActions } from '../ProjectActions.tsx';
import type { WorkspaceTab } from '../types.ts';
import type { useConstructionPlanner } from '../useConstructionPlanner.ts';
import { type OwnerMenuTools, SiteModeBar } from './SiteModeBar.tsx';
import { SiteNavigation } from './SiteNavigation.tsx';

type Planner = ReturnType<typeof useConstructionPlanner>;

export function buildOwnerMenuTools(p: Planner): OwnerMenuTools | undefined {
  if (!p.project || p.siteRole !== 'owner') return undefined;
  return {
    projectId: p.project.id,
    projectName: p.project.name,
    projects: p.projects.map((proj) => ({ id: proj.id, name: proj.name })),
    saveStatus: p.saveStatus,
    onSelectProject: (id) => void p.selectProject(id),
    onNewProject: () => p.openWizard('create'),
    onEditPlan: () => p.openWizard('edit'),
    onLoadSample: p.loadSample,
    onPrint: p.handlePrint,
    onOpenBackup: () => p.setIsExportModalOpen(true),
  };
}

export function PlannerSiteNav({
  planner: p,
  isOwnerView,
  ownerTools,
}: {
  planner: Planner;
  isOwnerView: boolean;
  ownerTools?: OwnerMenuTools;
}) {
  return (
    <>
      {!isOwnerView && !p.wizardOpen && <ProjectActions planner={p} showEmptyCard={false} />}
      {isOwnerView && p.error && (
        <InlineAlert tone="danger" role="alert">
          <p>{p.error}</p>
        </InlineAlert>
      )}
      {p.project && !p.wizardOpen && (
        <SiteModeBar
          role={p.siteRole}
          lang={p.siteLang}
          busy={p.isProjectChanging}
          ownerTools={ownerTools}
          onChangeLang={p.setSiteLang}
          onSwitchRole={(role: SiteRole) => p.switchSiteRole(role)}
        />
      )}
      {p.project && !p.wizardOpen && (
        <SiteNavigation
          role={p.siteRole}
          activeTab={p.activeTab}
          lang={p.siteLang}
          ownerTools={ownerTools}
          onSwitchRole={p.switchSiteRole}
          onSelectTab={(tab: WorkspaceTab) => p.setActiveTab(tab)}
          placement="top"
        />
      )}
    </>
  );
}
