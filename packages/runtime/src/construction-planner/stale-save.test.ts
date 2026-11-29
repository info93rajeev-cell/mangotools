import { expect, it } from 'vitest';
import { createIndexedDbProjectStore } from './idb-storage.ts';
import { serialIdbFactory } from './transaction-idb-test.ts';
import type { ConstructionProject } from './types.ts';

it('only one simultaneous stale-version save commits across store instances', async () => {
  const factory = serialIdbFactory();
  const a = createIndexedDbProjectStore(factory);
  const b = createIndexedDbProjectStore(factory);
  const project: ConstructionProject = {
    id: 'p',
    name: 'Base',
    schemaVersion: 1,
    version: 1,
    createdAt: '',
    updatedAt: '',
    currentRevisionNumber: 1,
    drawings: [],
    revisions: [{ revisionNumber: 1, createdAt: '', comment: '', members: [] }],
  };
  await a.saveProject(project);
  const outcomes = await Promise.allSettled([
    a.saveProject({ ...project, name: 'A' }),
    b.saveProject({ ...project, name: 'B' }),
  ]);
  expect(outcomes.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  expect(outcomes.filter((r) => r.status === 'rejected')).toHaveLength(1);
  expect((await a.getProject('p'))?.version).toBe(2);
  a.close();
  b.close();
});
