import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import type { WorkspaceTab } from '../types.ts';
import { SiteLabourView } from './SiteLabourView.tsx';
import { SiteMaterialsView } from './SiteMaterialsView.tsx';
import { SiteMoneyView } from './SiteMoneyView.tsx';
import { SiteStagesView } from './SiteStagesView.tsx';
import type { SiteLanguage } from './siteStrings.ts';

interface SiteWorkspaceTabProps {
  tab: 'work' | 'labour' | 'materials' | 'money';
  project: ConstructionProject;
  lang: SiteLanguage;
  busy: boolean;
  attendanceDay?: string | null;
  onOpenTab: (tab: WorkspaceTab) => void;
  onStartPlan: () => void;
  onOpenBackup: () => void;
  onPrint: () => void;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onOpenDrawingAt?: (drawingId: string, memberId?: string) => void;
}

export function SiteWorkspaceTab({
  tab,
  project,
  lang,
  busy,
  attendanceDay,
  onOpenTab,
  onStartPlan,
  onOpenBackup,
  onPrint,
  onUpdateSite,
  onUpdateProject,
  onOpenDrawingAt,
}: SiteWorkspaceTabProps) {
  if (tab === 'work') {
    return (
      <SiteStagesView
        project={project}
        lang={lang}
        busy={busy}
        onUpdateSite={onUpdateSite}
        onUpdateProject={onUpdateProject}
        onStartPlan={onStartPlan}
        onOpenTab={onOpenTab}
        onOpenDrawingAt={onOpenDrawingAt}
        onOpenBackup={onOpenBackup}
      />
    );
  }
  if (tab === 'labour') {
    return (
      <SiteLabourView
        key={project.id}
        firstDay={attendanceDay}
        project={project}
        lang={lang}
        busy={busy}
        onUpdateSite={onUpdateSite}
        onOpenBackup={onOpenBackup}
      />
    );
  }
  if (tab === 'materials') {
    return (
      <SiteMaterialsView
        key={project.id}
        project={project}
        lang={lang}
        busy={busy}
        onUpdateSite={onUpdateSite}
        onOpenBackup={onOpenBackup}
      />
    );
  }
  return (
    <SiteMoneyView
      key={project.id}
      project={project}
      lang={lang}
      busy={busy}
      onStartPlan={onStartPlan}
      onUpdateSite={onUpdateSite}
      onOpenBackup={onOpenBackup}
      onPrint={onPrint}
    />
  );
}
