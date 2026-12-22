import type { SiteRole } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { constructionPlannerStrings as t } from '../constructionPlannerStrings.ts';
import type { WorkspaceTab } from '../types.ts';
import type { useConstructionPlanner } from '../useConstructionPlanner.ts';
import shellCss from './engineerShell.module.css';
import { engineerText, engineerStrings as es } from './engineerStrings.ts';
import { deriveFloorBadge, type ProjectMenuTools, SiteModeBar } from './SiteModeBar.tsx';
import { SiteNavigation } from './SiteNavigation.tsx';

type Planner = ReturnType<typeof useConstructionPlanner>;

export function buildProjectMenuTools(p: Planner): Omit<ProjectMenuTools, 'onShowTour'> {
  return {
    hasProject: Boolean(p.project),
    projectId: p.project?.id ?? '',
    projectName: p.project?.name ?? '',
    isSample: Boolean(p.project?.id.startsWith('sample-')),
    floorLabel: deriveFloorBadge(p.project, p.siteLang),
    projects: p.projects.map((proj) => ({ id: proj.id, name: proj.name })),
    saveStatus: p.saveStatus,
    changing: p.isProjectChanging,
    onSelectProject: (id) => void p.selectProject(id),
    onNewProject: () => (p.siteRole === 'owner' ? p.openWizard('create') : void p.createProject()),
    onEditPlan: () => p.openWizard('edit'),
    onLoadSample: p.loadSample,
    onPrint: p.handlePrint,
    onOpenBackup: () => p.setIsExportModalOpen(true),
  };
}

export const buildOwnerMenuTools = buildProjectMenuTools;

export function PlannerSiteNav({
  planner: p,
  isOwnerView,
  projectTools,
  onSwitchRole,
}: {
  planner: Planner;
  isOwnerView: boolean;
  projectTools: ProjectMenuTools;
  onSwitchRole: (role: SiteRole) => void;
}) {
  const [dismissedSampleId, setDismissedSampleId] = useState<string | null>(null);
  const showPending = !isOwnerView && p.sheets.some((sheet) => sheet.status === 'Pending');
  const projectId = p.project?.id ?? '';
  const showSampleBanner =
    !isOwnerView && projectId.startsWith('sample-') && dismissedSampleId !== projectId;

  return (
    <>
      {!p.wizardOpen && (
        <SiteModeBar
          role={p.siteRole}
          lang={p.siteLang}
          busy={p.isProjectChanging}
          tools={projectTools}
          onChangeLang={p.setSiteLang}
          onSwitchRole={onSwitchRole}
        />
      )}
      {p.error && (
        <InlineAlert tone="danger" role="alert">
          <p>{p.error}</p>
          {p.project && !isOwnerView && (
            <Button variant="secondary" onClick={() => void p.selectProject(p.project?.id ?? '')}>
              {t.reloadSaved}
            </Button>
          )}
        </InlineAlert>
      )}
      {showSampleBanner && (
        <div class={`${shellCss.sampleBanner} no-print`} role="note">
          <span class={shellCss.sampleBannerText}>
            <Icon name="folder-open" />
            <span>{engineerText(es.sampleOpenNotice, p.siteLang)}</span>
          </span>
          <button
            type="button"
            class={shellCss.bannerCloseBtn}
            aria-label={engineerText(es.dismissBtn, p.siteLang)}
            onClick={() => setDismissedSampleId(projectId)}
          >
            <Icon name="x" />
          </button>
        </div>
      )}
      {showPending && (
        <InlineAlert tone="warning" role="status">
          <p>{engineerText(es.metadataMissingNotice, p.siteLang)}</p>
        </InlineAlert>
      )}
      {p.project && !p.wizardOpen && (
        <SiteNavigation
          role={p.siteRole}
          activeTab={p.activeTab}
          lang={p.siteLang}
          menuTools={projectTools}
          onSwitchRole={onSwitchRole}
          onSelectTab={(tab: WorkspaceTab) => p.setActiveTab(tab)}
          placement="top"
        />
      )}
    </>
  );
}
