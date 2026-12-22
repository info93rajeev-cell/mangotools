import { expect, it } from 'vitest';
import { exportProject, importProject } from './export.ts';
import { CURRENT_SCHEMA_VERSION } from './schemas.ts';

it('round trips project heights, allows older projects and rejects invalid floor overrides', () => {
  const createdAt = '2026-12-22T00:00:00Z';
  const project = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    version: 1,
    id: 'test',
    name: 'House',
    createdAt,
    updatedAt: createdAt,
    drawings: [],
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt, comment: 'Original', members: [] }],
  };
  expect(importProject(exportProject(project)).status).toBe('success');
  const sheetHeights = {
    plinthMm: 450,
    depthMm: 1050,
    typicalMm: 3000,
    floors: { 1: { floorTopMm: 3000, storeyHeightMm: 3150 } },
  };
  const result = importProject(exportProject({ ...project, sheetHeights }));
  if (result.status !== 'success') throw Error('restore');
  expect(result.project.sheetHeights).toEqual(sheetHeights);
  expect(() =>
    importProject(
      exportProject({
        ...project,
        sheetHeights: { ...sheetHeights, floors: { 61: { floorTopMm: 0 } } },
      }),
    ),
  ).toThrow();
});
