import {
  type ImportProjectResult,
  restoreImportedProject,
  type SiteRole,
} from '@mangotools/runtime';
import { attachDrawingBatch, type DrawingEntry } from './drawingBatch.ts';
import { saveMemberRevision } from './memberCalculation.ts';
import type { PlannerSession } from './plannerSession.ts';
import { createEmptyProject } from './projectModel.ts';
import { createSampleProject } from './sampleData.ts';
import { createSampleDrawingBytes } from './sampleDrawingAssets.ts';
import type { SheetMetadata } from './types.ts';

function freshSampleBundle() {
  const sample = createSampleProject();
  const drawings = createSampleDrawingBytes();
  sample.id = `sample-${crypto.randomUUID()}`;
  sample.drawings = sample.drawings.map((d) => {
    const bytes = drawings.get(d.id);
    return {
      ...d,
      fileSizeBytes: bytes?.byteLength ?? 0,
      status: bytes ? ('Uploaded' as const) : ('Pending' as const),
    };
  });
  return { sample, drawings };
}

export function projectActions(session: PlannerSession, refresh: () => Promise<void>) {
  const store = session.store;
  const newProject = async () => {
    await session.install(createEmptyProject(crypto.randomUUID(), new Date().toISOString()));
    await refresh();
  };
  const isSample = (item: { id: string }) => item.id.startsWith('sample-');
  const installSample = async (role: SiteRole | undefined) => {
    const old = (await store.listProjects()).filter(isSample);
    const { sample, drawings } = freshSampleBundle();
    if (role && sample.site) sample.site = { ...sample.site, role };
    await session.install(sample, drawings);
    await saveMemberRevision(session, sample.revisions[0].members);
    for (const item of old) await store.deleteProject(item.id);
    await refresh();
  };
  /** Opens the sample that is there already, with what the person tried in it. */
  const loadSample = async (asRole?: SiteRole) => {
    // From the menu it opens in the view the person is already in.
    const role = asRole ?? session.project?.site?.role;
    const [found] = (await store.listProjects()).filter(isSample);
    if (!found) return installSample(role);
    await session.flush();
    await session.open(found.id);
    if (role && session.project?.site && session.project.site.role !== role)
      await session.update((p) => (p.site ? { ...p, site: { ...p.site, role } } : p));
    await refresh();
  };
  const resetSample = () => installSample(session.project?.site?.role);
  /** Removes the project with its drawings, then opens the one used last. */
  const deleteProject = async (id: string) => {
    // A change that could not be saved must not keep the project from being removed.
    await session.flush().catch(() => {});
    await store.deleteProject(id);
    const [next] = await store.listProjects();
    if (next) await session.open(next.id);
    else session.close();
    await refresh();
  };
  const restore = async (result: ImportProjectResult) => {
    await session.flush();
    const accepted =
      result.status === 'success'
        ? {
            ...result,
            project: {
              ...result.project,
              drawings: result.project.drawings.map((drawing) => ({
                ...drawing,
                status: result.drawingBinaries?.has(drawing.id)
                  ? ('Uploaded' as const)
                  : ('Pending' as const),
              })),
            },
          }
        : result;
    const restored = await restoreImportedProject(store, accepted);
    await session.open(restored.id);
    await refresh();
  };
  return {
    newProject,
    loadSample,
    resetSample,
    deleteProject,
    restore,
    refresh,
    openProject: async (id: string) => {
      await session.open(id);
      await refresh();
    },
    addDrawings: (entries: DrawingEntry[]) => attachDrawingBatch(session, entries),
    addDrawing: (sheet: SheetMetadata, file: File) =>
      attachDrawingBatch(session, [{ sheet, file }]),
  };
}
