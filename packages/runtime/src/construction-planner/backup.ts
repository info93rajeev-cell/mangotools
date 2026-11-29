import { exportProject } from './export.ts';
import type { ConstructionProject, ImportProjectResult, ProjectStore } from './types.ts';

export async function exportStoredProject(
  store: ProjectStore,
  project: ConstructionProject,
  includeDrawings: boolean,
): Promise<string> {
  const drawingBinaries = new Map<string, ArrayBuffer>();
  if (includeDrawings) {
    for (const drawing of project.drawings) {
      const data = await store.getDrawing(project.id, drawing.id);
      if (!data)
        throw new Error(
          'A referenced drawing file is unavailable. Export without attachments or reattach the file.',
        );
      drawingBinaries.set(drawing.id, data instanceof Blob ? await data.arrayBuffer() : data);
    }
  }
  return exportProject(project, { includeDrawings, drawingBinaries });
}

export async function restoreImportedProject(
  store: ProjectStore,
  result: ImportProjectResult,
): Promise<ConstructionProject> {
  if (result.status !== 'success')
    throw new Error('Resolve the project conflict before restoring.');
  const project = { ...result.project, version: 1 };
  await store.restoreProject(
    project,
    result.drawingBinaries ?? new Map(),
    result.action === 'replaced',
  );
  return project;
}
