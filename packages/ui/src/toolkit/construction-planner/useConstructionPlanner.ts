import {
  createEmptySite,
  exportStoredProject,
  type SiteManagement,
  type SiteRole,
} from '@mangotools/runtime';
import { useEffect, useRef } from 'preact/hooks';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import type { DrawingEntry } from './drawingBatch.ts';
import {
  projectMetrics,
  projectOverview,
  projectRecentWork,
  projectSheets,
} from './projectModel.ts';
import { attachOwnerSitePlan, installOwnerSiteProject, withFloors } from './site/ownerProject.ts';
import type { OwnerWizardResult } from './site/useOwnerWizard.ts';
import type { ProjectOverviewState, SheetMetadata, WorkspaceTab } from './types.ts';
import { useDrawingAvailability } from './useDrawingAvailability.ts';
import { type PrintTarget, usePlannerControls } from './usePlannerControls.ts';
import { usePlannerStorage } from './usePlannerStorage.ts';

/** A project without site records was started by an engineer; an owner's has them from the start. */
const DEFAULT_ROLE: SiteRole = 'engineer';

type Controls = ReturnType<typeof usePlannerControls>;

/** A project opens on its first tab. Only a reload of the page keeps the tab that was open. */
function useSyncProjectTab(
  project: ReturnType<typeof usePlannerStorage>['project'],
  { setWizardOpen, resetTab, restoreTab }: Controls,
) {
  const lastProjectId = useRef<string | undefined>(undefined);
  useEffect(() => {
    const id = project?.id;
    if (id === lastProjectId.current) return;
    const firstLoad = lastProjectId.current === undefined;
    lastProjectId.current = id;
    if (!project || !id) return resetTab('setup', '');
    setWizardOpen(false);
    if (firstLoad && restoreTab(id)) return;
    resetTab(firstTab(project.site?.role), id);
  }, [project]);
}

const firstTab = (role: SiteRole | undefined): WorkspaceTab =>
  role === 'owner' ? 'today' : 'setup';

function createSitePlannerHandlers(
  storage: ReturnType<typeof usePlannerStorage>,
  controls: ReturnType<typeof usePlannerControls>,
  runAction: (action: () => Promise<unknown>) => Promise<void>,
) {
  return {
    setOverviewField: (key: keyof ProjectOverviewState, value: string) => {
      if (!storage.project) return storage.setError(t.createFirst);
      if (key === 'floors') {
        const { project } = storage;
        // Tried here first, so floors that still hold records are refused before anything changes.
        return void runAction(async () => {
          withFloors(project, value, controls.siteLang);
          await storage.updateProject((p) => withFloors(p, value, controls.siteLang));
        });
      }
      void runAction(() =>
        storage.updateProject((p) =>
          key === 'projectName'
            ? { ...p, name: value }
            : { ...p, overview: { ...projectOverview(p), [key]: value } },
        ),
      );
    },
    completeOwnerSetup: async (result: OwnerWizardResult) => {
      controls.setIsProjectChanging(true);
      try {
        if (storage.project && controls.wizardMode === 'edit') {
          const role = storage.project.site?.role ?? DEFAULT_ROLE;
          await attachOwnerSitePlan(storage.session, result, controls.siteLang, role);
        } else {
          await installOwnerSiteProject(storage.session, result, storage.refresh);
        }
        controls.setWizardOpen(false);
        controls.resetTab('today');
      } finally {
        controls.setIsProjectChanging(false);
      }
    },
    switchSiteRole: (nextRole: SiteRole) => {
      if (!storage.project) return;
      if (storage.project.site?.role === 'engineer' && nextRole === 'owner') {
        try {
          sessionStorage.setItem('cp-last-engineer-tab', controls.activeTab);
        } catch {
          /* ignore */
        }
      }
      void runAction(async () => {
        await storage.updateProject((p) => ({
          ...p,
          site: p.site ? { ...p.site, role: nextRole } : createEmptySite(nextRole),
        }));
        let targetTab = firstTab(nextRole);
        if (nextRole === 'engineer') {
          try {
            const saved = sessionStorage.getItem('cp-last-engineer-tab') as WorkspaceTab | null;
            if (saved) targetTab = saved;
          } catch {
            /* ignore */
          }
        }
        controls.resetTab(targetTab);
      });
    },
    updateSite: async (updater: (site: SiteManagement) => SiteManagement) => {
      if (!storage.project) return;
      await runAction(() =>
        storage.updateProject((p) => ({
          ...p,
          site: updater(p.site ?? createEmptySite(DEFAULT_ROLE)),
        })),
      );
    },
  };
}

export function useConstructionPlanner(notify?: (message: string) => void) {
  const controls = usePlannerControls();
  const storage = usePlannerStorage();
  const attached = useDrawingAvailability(storage.project, storage.store);
  const sheets = projectSheets(storage.project, attached);
  useSyncProjectTab(storage.project, controls);

  const runAction = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (e) {
      storage.setError(e instanceof Error ? e.message : t.fileReadFailed);
    }
  };
  const changeProject = async (action: () => Promise<unknown>) => {
    controls.setIsProjectChanging(true);
    try {
      await runAction(action);
    } finally {
      controls.setIsProjectChanging(false);
    }
  };
  return {
    ...storage,
    ...controls,
    ...createSitePlannerHandlers(storage, controls, runAction),
    siteRole: storage.project?.site?.role ?? DEFAULT_ROLE,
    overview: { ...projectOverview(storage.project), projectName: storage.project?.name ?? '' },
    sheets,
    metrics: {
      ...projectMetrics(storage.project, controls.siteLang),
      pendingDrawings: sheets.filter((sheet) => sheet.status !== 'Uploaded').length,
    },
    recentWork: projectRecentWork(storage.project),
    uploadSheet: sheets.find((sheet) => sheet.id === controls.uploadTarget),
    loadSample: (role?: SiteRole) => changeProject(() => storage.loadSample(role)),
    resetSample: () => changeProject(storage.resetSample),
    deleteProject: (id: string) => changeProject(() => storage.deleteProject(id)),
    createProject: () => changeProject(storage.newProject),
    selectProject: (id: string) => changeProject(() => storage.openProject(id)),
    exportProjectFile: async (include: boolean) => {
      await storage.session.flush();
      const project = storage.session.project;
      if (!project) throw new Error(t.createFirst);
      return exportStoredProject(storage.store, project, include);
    },
    addSheet: async (sheet: SheetMetadata, file: File) => {
      await storage.addDrawing(sheet, file);
      notify?.(t.attachmentSaved);
    },
    addSheets: async (entries: DrawingEntry[]) => {
      await storage.addDrawings(entries);
      notify?.(t.attachmentSaved);
    },
    printOnly: (target: PrintTarget) =>
      runAction(async () => {
        await storage.session.flush();
        controls.setPrintTarget(target);
        // Two frames: the first draws the chosen papers, the second is after they are on the page.
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        window.print();
        controls.setPrintTarget('all');
      }),
    handlePrint: () =>
      runAction(async () => {
        await storage.session.flush();
        window.print();
      }),
  };
}
