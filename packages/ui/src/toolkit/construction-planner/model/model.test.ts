import { describe, expect, it } from 'vitest';
import { buildModelSchema } from '../../../../../runtime/src/construction-planner/build-part-schemas.ts';
import {
  buildSectionReportText,
  computeTradeProgress,
  filterVisibleParts,
  recordPartStep,
  togglePartPlanned,
  undoLastPartStep,
} from './modelActions.ts';
import { buildSceneBuffers, clipBoxToHeight, isWallCutLow } from './modelGeometry.ts';
import { evaluatePartGuard } from './modelGuards.ts';
import { modelZones, zoneLabel } from './modelStrings.ts';
import { createSampleBuildModel } from './sampleBuildModel.ts';

describe('CP-17 living model', () => {
  it('creates a valid sample BuildModel passing buildModelSchema', () => {
    const model = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
    expect(model.rooms.length).toBe(4);
    expect(model.parts.length).toBeGreaterThan(80);
    const parsed = buildModelSchema.safeParse(model);
    if (!parsed.success) {
      throw new Error(JSON.stringify(parsed.error.issues.slice(0, 5), null, 2));
    }
    expect(parsed.success).toBe(true);
  });

  it('records steps, blocks unconfirmed parts, toggles tomorrow, and undoes last step', () => {
    const model = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
    const target = model.parts.find((p) => p.id === 'WALL-H01@0');
    if (!target) throw new Error('Expected WALL-H01@0 in sample model');
    expect(target.log.length).toBe(1);

    const planned = togglePartPlanned(model, target.id, '2026-12-23');
    expect(planned.parts.find((p) => p.id === target.id)?.plannedFor).toBe('2026-12-23');

    const recorded = recordPartStep(planned, target.id, {
      date: '2026-12-22',
      by: 'Ramu',
      note: 'OK',
    });
    const after = recorded.parts.find((p) => p.id === target.id);
    expect(after?.log.length).toBe(2);
    expect(after?.plannedFor).toBeUndefined();

    const undone = undoLastPartStep(recorded, target.id);
    expect(undone.parts.find((p) => p.id === target.id)?.log.length).toBe(1);

    const unconfirmedModel = {
      ...model,
      parts: model.parts.map((p) => (p.id === 'C1-A1@0' ? { ...p, confirmed: false, log: [] } : p)),
    };
    const blocked = recordPartStep(unconfirmedModel, 'C1-A1@0', { date: '2026-12-22' });
    expect(blocked.parts.find((p) => p.id === 'C1-A1@0')?.log.length).toBe(0);
  });

  it('evaluates order guards and locks slab prop removal', () => {
    const model = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
    const firstFloorWall = model.parts.find((p) => p.id === 'WALL-H00@1');
    if (!firstFloorWall) throw new Error('Expected WALL-H00@1 in sample model');
    const masonryGuard = evaluatePartGuard(firstFloorWall, model.parts, 'en');
    expect(masonryGuard.blocked).toBe(true);
    expect(masonryGuard.hardLock).toBe(false);

    const slab = model.parts.find((p) => p.id === 'S1@1');
    if (!slab) throw new Error('Expected S1@1 in sample model');
    const slabAtPropStep = {
      ...slab,
      log: [
        { id: 'x0', step: 0, date: '2026-12-20' },
        { id: 'x1', step: 1, date: '2026-12-21' },
        { id: 'x2', step: 2, date: '2026-12-22' },
      ],
    };
    const propGuard = evaluatePartGuard(slabAtPropStep, model.parts, 'en');
    expect(propGuard).toMatchObject({ hardLock: true, blocked: true });
    const stage = (status: 'in-progress' | 'done') => [
      {
        id: 'prop-removal@1',
        templateId: 'prop-removal',
        floor: 1,
        status,
        progressPercent: 50,
        checksDone: [],
      },
    ];
    expect(evaluatePartGuard(slabAtPropStep, model.parts, 'en', stage('in-progress')).blocked).toBe(
      true,
    );
    expect(evaluatePartGuard(slabAtPropStep, model.parts, 'en', stage('done')).blocked).toBe(false);
  });

  it('names levels from the parts, for houses of any height', () => {
    const model = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
    expect(modelZones(model.parts)).toEqual(['-1', '0', '1', '2', 'all']);
    expect(zoneLabel('2', model.parts, 'en')).toBe('Roof');
    const taller = [...model.parts, { ...model.parts[0], id: 'c', kind: 'column', level: 2 }];
    expect(zoneLabel('2', taller as typeof model.parts, 'en')).toBe('Floor 2');
  });

  it('builds geometry buffers with dashed lines for unconfirmed parts and cuts near walls low', () => {
    const model = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
    const ground = filterVisibleParts(model.parts, '0', '');
    const withUnconfirmed = ground.map((p) =>
      p.id === 'C1-A1@0' ? { ...p, confirmed: false, log: [] } : p,
    );
    const buf = buildSceneBuffers({
      parts: withUnconfirmed,
      zone: '0',
      trade: '',
      selectedId: 'WALL-H01@0',
      statusLook: false,
      dark: false,
      yaw: -0.62,
    });
    expect(buf.opaque.length).toBeGreaterThan(0);
    expect(buf.lines.length).toBeGreaterThan(0);

    const frontWall = ground.find((p) => p.facts?.out === '0,-1');
    if (!frontWall) throw new Error('Expected front outer wall in sample model');
    expect(isWallCutLow(frontWall, '0', -0.62)).toBe(true);
    expect(isWallCutLow(frontWall, 'all', -0.62)).toBe(false);
    expect(clipBoxToHeight({ x: 0, y: 0, z: 0, dx: 100, dy: 100, dz: 3000 }, 900)?.dz).toBe(900);
  });

  it('computes trade progress and builds section report text', () => {
    const model = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
    const ground = filterVisibleParts(model.parts, '0', '');
    const progress = computeTradeProgress(ground);
    expect(progress.length).toBeGreaterThanOrEqual(4);
    const text = buildSectionReportText({
      parts: ground,
      rooms: model.rooms,
      zone: '0',
      roomId: '',
      lang: 'hi',
      role: 'owner',
      date: '2026-12-22',
    });
    expect(text).toContain('साइट रिपोर्ट');
    expect(text).toContain('भूतल');
  });
});
