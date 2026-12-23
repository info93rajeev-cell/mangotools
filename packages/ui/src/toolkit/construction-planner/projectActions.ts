import { type ImportProjectResult, restoreImportedProject } from '@mangotools/runtime';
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
  const loadSample = async () => {
    // The sample opens in the view the person is already in.
    const role = session.project?.site?.role;
    const { sample, drawings } = freshSampleBundle();
    if (role && sample.site) sample.site = { ...sample.site, role };
    await session.install(sample, drawings);
    await saveMemberRevision(session, sample.revisions[0].members);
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
