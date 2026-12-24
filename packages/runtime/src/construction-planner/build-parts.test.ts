import { describe, expect, it } from 'vitest';
import {
  BUILD_PART_STEPS,
  BUILD_PART_TRADE,
  type BuildModel,
  type BuildPart,
} from './build-part-types.ts';
import { exportProject, importProject } from './export.ts';
import { CURRENT_SCHEMA_VERSION } from './schemas.ts';
import type { ConstructionProject } from './types.ts';

const at = '2026-12-22T06:00:00Z';
const wall: BuildPart = {
  id: 'w1',
  mark: 'W-A1',
  kind: 'wall',
  level: 0,
  roomIds: ['kitchen'],
  source: { drawingId: 'a-01', page: 1, x: 0.2, y: 0.3, width: 0.1, height: 0.05 },
  boxes: [{ x: 115, y: -115, z: 0, dx: 3270, dy: 230, dz: 3000 }],
  confirmed: true,
  facts: { mortar: '1:6' },
  plannedFor: '2026-12-23',
  log: [{ id: 'e1', step: 0, date: '2026-12-22', by: 'Ramu', note: 'Up to lintel' }],
};
const model: BuildModel = { rooms: [{ id: 'kitchen', name: 'रसोई', level: 0 }], parts: [wall] };

function project(buildModel: unknown): ConstructionProject {
  return {
    id: 'home',
    name: 'Home',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    version: 1,
    createdAt: at,
    updatedAt: at,
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt: at, comment: 'Start', members: [] }],
    drawings: [],
    buildModel: buildModel as BuildModel,
  };
}

function importModel(buildModel: unknown) {
  const bundle = { schemaVersion: CURRENT_SCHEMA_VERSION, exportedAt: at };
  return () => importProject(JSON.stringify({ ...bundle, project: project(buildModel) }));
}

describe('build model', () => {
  it('survives a backup round trip', () => {
    const result = importProject(exportProject(project(model)));
    if (result.status !== 'success') throw new Error('Expected import to succeed');
    expect(result.project.buildModel).toEqual(model);
  });

  it('has a trade for every kind of part', () => {
    expect(Object.keys(BUILD_PART_TRADE)).toEqual(Object.keys(BUILD_PART_STEPS));
  });

  it.each<[string, Partial<BuildPart>]>([
    ['a skipped step', { log: [{ id: 'e1', step: 1, date: '2026-12-22' }] }],
    ['work on a part nobody accepted', { confirmed: false }],
    ['an unknown room', { roomIds: ['garage'] }],
    ['a flat box', { boxes: [{ x: 0, y: 0, z: 0, dx: 0, dy: 1, dz: 1 }] }],
    ['a date that does not exist', { plannedFor: '2026-02-30' }],
  ])('rejects %s', (_name, change) => {
    expect(importModel({ ...model, parts: [{ ...wall, ...change }] })).toThrow('Invalid');
  });

  it('rejects two parts with one id', () => {
    expect(importModel({ ...model, parts: [wall, { ...wall, log: [] }] })).toThrow('Invalid');
  });
});
