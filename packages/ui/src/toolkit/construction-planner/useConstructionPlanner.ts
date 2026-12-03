import { exportStoredProject } from '@mangotools/runtime';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import type { DrawingEntry } from './drawingBatch.ts';
import {
  projectMetrics,
  projectOverview,
  projectRecentWork,
  projectSheets,
} from './projectModel.ts';
import type { ProjectOverviewState, SheetMetadata } from './types.ts';
import { useDrawingAvailability } from './useDrawingAvailability.ts';
import { usePlannerControls } from './usePlannerControls.ts';
import { usePlannerStorage } from './usePlannerStorage.ts';

export function useConstructionPlanner(notify?: (message: string) => void) {
  const controls = usePlannerControls();
  const storage = usePlannerStorage();
  const attached = useDrawingAvailability(storage.project, storage.store);
  const sheets = projectSheets(storage.project, attached);
  const overview: ProjectOverviewState = {
    ...projectOverview(storage.project),
    projectName: storage.project?.name ?? '',
  };
  const runAction = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (e) {
      storage.setError(e instanceof Error ? e.message : t.fileReadFailed);
    }
  };
  const setOverviewField = (key: keyof ProjectOverviewState, value: string) => {
    if (!storage.project) {
      storage.setError(t.createFirst);
      return;
    }
    void runAction(() =>
      storage.updateProject((p) =>
        key === 'projectName'
          ? { ...p, name: value }
          : { ...p, overview: { ...projectOverview(p), [key]: value } },
      ),
    );
  };
  const addSheet = async (sheet: SheetMetadata, file: File) => {
    await storage.addDrawing(sheet, file);
    notify?.(t.attachmentSaved);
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
    overview,
    setOverviewField,
    sheets,
    metrics: {
      ...projectMetrics(storage.project),
      pendingDrawings: sheets.filter((sheet) => sheet.status !== 'Uploaded').length,
    },
    recentWork: projectRecentWork(storage.project),
    uploadSheet: sheets.find((sheet) => sheet.id === controls.uploadTarget),
    loadSample: () => changeProject(storage.loadSample),
    createProject: () => changeProject(storage.newProject),
    selectProject: (id: string) => changeProject(() => storage.openProject(id)),
    exportProjectFile: async (include: boolean) => {
      await storage.session.flush();
      const project = storage.session.project;
      if (!project) throw new Error(t.createFirst);
      return exportStoredProject(storage.store, project, include);
    },
    addSheet,
    addSheets: async (entries: DrawingEntry[]) => {
      await storage.addDrawings(entries);
      notify?.(t.attachmentSaved);
    },
    handlePrint: () =>
      runAction(async () => {
        await storage.session.flush();
        window.print();
      }),
  };
}
