import { drawingWrites } from './drawing-writes.ts';
import { CURRENT_SCHEMA_VERSION } from './schemas.ts';
import { assertRevisionsImmutable, cloneVal, STORE_DRAWINGS, STORE_PROJECTS } from './storage.ts';
import type { ConstructionProject } from './types.ts';

function nextSavedProject(project: ConstructionProject, existing?: ConstructionProject) {
  if (existing && project.version !== existing.version)
    throw new Error(
      'Project was modified by another tab or session. Reload to see the latest changes.',
    );
  if (existing) assertRevisionsImmutable(existing, project);
  return {
    ...cloneVal(project),
    schemaVersion: project.schemaVersion ?? CURRENT_SCHEMA_VERSION,
    version: existing ? existing.version + 1 : (project.version ?? 1),
  };
}
export function saveProjectTransaction(
  db: IDBDatabase,
  project: ConstructionProject,
  drawings?: Map<string, ArrayBuffer>,
): Promise<void> {
  const binaries = drawingWrites(project, drawings);
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_PROJECTS, STORE_DRAWINGS], 'readwrite');
    const store = tx.objectStore(STORE_PROJECTS);
    const req = store.get(project.id);
    let failure: Error | undefined;
    req.onsuccess = () => {
      try {
        const existing = req.result as ConstructionProject | undefined;
        store.put(nextSavedProject(project, existing));
        for (const [drawingId, data] of binaries)
          tx.objectStore(STORE_DRAWINGS).put({ projectId: project.id, drawingId, data });
      } catch (error) {
        failure = error instanceof Error ? error : new Error('Project save failed.');
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () =>
      reject(failure ?? tx.error ?? new Error('Project save failed.'));
  });
}
