import { type ImportProjectResult, restoreImportedProject } from '@mangotools/runtime';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { saveMemberRevision } from './memberCalculation.ts';
import type { PlannerSession } from './plannerSession.ts';
import { createEmptyProject } from './projectModel.ts';
import { createSampleProject, SAMPLE_PROJECT_OVERVIEW } from './sampleData.ts';
import type { SheetMetadata } from './types.ts';

async function attachDrawing(session: PlannerSession, sheet: SheetMetadata, file: File) {
  await session.flush();
  const project = session.project;
  if (!project) throw new Error(t.createFirst);
  const bytes = await file.arrayBuffer();
  await session.update(
    (p) => {
      if (p.id !== project.id) throw new Error(t.drawingProjectChanged);
      return {
        ...p,
        drawings: [
          ...p.drawings.filter((drawing) => drawing.id !== sheet.id),
          {
            id: sheet.id,
            fileName: file.name,
            fileSizeBytes: file.size,
            mimeType: file.type,
            uploadedAt: sheet.uploadedAt,
            category: sheet.category,
            sheetNumber: sheet.sheetNumber,
            title: sheet.name,
            revision: sheet.revision,
            status: 'Uploaded',
          },
        ],
      };
    },
    new Map([[sheet.id, bytes]]),
  );
}

function freshSample() {
  const sample = createSampleProject();
  sample.id = `sample-${crypto.randomUUID()}`;
  const { projectName: _name, ...overview } = SAMPLE_PROJECT_OVERVIEW;
  sample.overview = overview;
  sample.drawings = sample.drawings.map((d) => ({ ...d, status: 'Pending' }));
  return sample;
}

export function projectActions(session: PlannerSession, refresh: () => Promise<void>) {
  const store = session.store;
  const newProject = async () => {
    await session.install(createEmptyProject(crypto.randomUUID(), new Date().toISOString()));
    await refresh();
  };
  const loadSample = async () => {
    const sample = freshSample();
    await session.install(sample);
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
    addDrawing: (sheet: SheetMetadata, file: File) => attachDrawing(session, sheet, file),
  };
}
