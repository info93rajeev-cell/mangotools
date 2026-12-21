import { CURRENT_SCHEMA_VERSION } from './schemas.ts';
import type { ConstructionProject } from './types.ts';

export function migrateConstructionProject(project: ConstructionProject): ConstructionProject {
  return project.schemaVersion < CURRENT_SCHEMA_VERSION
    ? { ...project, schemaVersion: CURRENT_SCHEMA_VERSION }
    : project;
}

export function migrateStoredProjects(store: IDBObjectStore): void {
  const request = store.openCursor();
  request.onsuccess = () => {
    const cursor = request.result;
    if (!cursor) return;
    const project = cursor.value as ConstructionProject;
    const migrated = migrateConstructionProject(project);
    if (migrated !== project) cursor.update(migrated);
    cursor.continue();
  };
}
