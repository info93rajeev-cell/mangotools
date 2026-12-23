import type { SiteStage } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import type { StageLinkedMemberRow } from '../stageProgressHelpers.ts';
import { cubeAnswered, lowCube, lowCubesUnder, openLowCubes } from './cubeResult.ts';
import { partsTruth } from './partsTruth.ts';
import { reopenStage, undoStageStart } from './stageActions.ts';
import { createSiteStages } from './stageBuilder.ts';
import {
  activeSiteStage,
  floorGroups,
  inPhaseOrder,
  nextOpenStage,
  stageReadiness,
} from './stageOrder.ts';
import { stageStop } from './stageStop.ts';

const today = '2027-03-01';
const upTo = (ids: string[], storeys = 2, extra: Record<string, Partial<SiteStage>> = {}) =>
  createSiteStages(storeys).map((stage) => ({
    ...stage,
    ...(ids.includes(stage.id) ? { status: 'done' as const, actualFinish: '2027-01-01' } : {}),
    ...extra[stage.id],
  }));
const GROUND = [
  'design',
  'approvals',
  'site-setup',
  'layout',
  'excavation',
  'pcc',
  'footing',
  'plinth',
  'backfill',
];
const get = (stages: SiteStage[], id: string) => {
  const found = stages.find((stage) => stage.id === id);
  if (!found) throw new Error(id);
  return found;
};

describe('the next work', () => {
  it('goes from the ground columns to the ground slab, not to the columns above', () => {
    const stages = upTo([...GROUND, 'columns@0']);
    expect(nextOpenStage(stages, 'columns@0', { todayIso: today })?.id).toBe('slab-steel@0');
    expect(activeSiteStage(stages, { todayIso: today })?.id).toBe('slab-steel@0');
    const cast = upTo([...GROUND, 'columns@0', 'slab-steel@0', 'slab-concrete@0']);
    expect(activeSiteStage(cast, { todayIso: today })?.id).toBe('columns@1');
  });

  it('builds the walls first in a house without columns', () => {
    const stages = upTo(GROUND, 1);
    const flow = { todayIso: today, wallsCarrySlab: true };
    expect(activeSiteStage(stages, flow)?.id).toBe('brickwork@0');
    expect(stageReadiness(get(stages, 'slab-steel@0'), { ...flow, stages }).first[0]?.id).toBe(
      'brickwork@0',
    );
  });

  it('says why a stage cannot start', () => {
    const stages = upTo([...GROUND, 'columns@0'], 1);
    const ready = (id: string, list = stages, day = today) =>
      stageReadiness(get(list, id), { stages: list, todayIso: day });
    expect(ready('slab-steel@0').state).toBe('ready');
    expect(ready('slab-concrete@0')).toMatchObject({
      state: 'earlier',
      first: [{ id: 'slab-steel@0' }],
    });
    const running = upTo([...GROUND, 'columns@0'], 1, {
      'slab-steel@0': { status: 'in-progress' },
    });
    expect(ready('slab-concrete@0', running).state).toBe('stopped');
    const cast = upTo([...GROUND, 'columns@0', 'slab-steel@0', 'slab-concrete@0'], 1);
    expect(ready('prop-removal@0', cast, '2027-01-10')).toMatchObject({
      state: 'wait',
      notBefore: '2027-01-15',
    });
    expect(ready('prop-removal@0', cast, '2027-01-15').state).toBe('ready');
  });

  it('lists a phase floor by floor, by date inside a floor', () => {
    const own = createSiteStages(2).filter((stage) => /columns|slab-steel/.test(stage.id));
    const starts: Record<string, number> = { 'slab-steel@0': 5, 'columns@0': 1, 'columns@1': 20 };
    const order = inPhaseOrder(own, (id) => starts[id] ?? 30);
    expect(order.map((stage) => stage.id)).toEqual([
      'columns@0',
      'slab-steel@0',
      'columns@1',
      'slab-steel@1',
    ]);
    expect(floorGroups(order).map((group) => group.floor)).toEqual([0, 1]);
  });
});

describe('a low cube result', () => {
  const cast = [...GROUND, 'columns@0', 'slab-steel@0', 'slab-concrete@0', 'slab-concrete@1'];
  const withCube = (patch: Partial<SiteStage>) => upTo(cast, 2, { 'slab-concrete@0': patch });
  const slab = (patch: Partial<SiteStage>) => get(withCube(patch), 'slab-concrete@0');

  it('is measured against the grade on the drawing, M20 when none is chosen', () => {
    expect(lowCube(slab({ cubeResults: { day28: '16.9' } }))).toMatchObject({ limit: 17 });
    expect(lowCube(slab({ cubeResults: { day28: '17' } }))).toBeNull();
    expect(lowCube(slab({ cubeResults: { day7: '12.9' } }))).toMatchObject({ limit: 13 });
    expect(lowCube(slab({ cubeResults: { day7: '13' } }))).toBeNull();
    expect(lowCube(slab({ cubeResults: { day7: '5', day28: '24' } }))).toBeNull();
    expect(lowCube(slab({ concreteGrade: 'M25', cubeResults: { day28: '21' } }))).toMatchObject({
      limit: 22,
    });
  });

  it('stops the props and the work above until the engineer answers for that number', () => {
    const stages = withCube({ cubeResults: { day7: '5', day28: '8' } });
    const site = { storeys: 2, todayIso: today, lang: 'en' as const };
    const stop = (list: SiteStage[], id: string) =>
      stageStop(get(list, id), { ...site, stages: list });
    expect(stop(stages, 'prop-removal@0')).toMatchObject({
      skipped: [],
      first: [{ id: 'slab-concrete@0' }],
    });
    expect(stop(stages, 'columns@1')?.names[0]).toContain('8 N/mm²');
    expect(lowCubesUnder(get(stages, 'brickwork@0'), stages, 2)).toEqual([]);
    expect(lowCubesUnder(get(stages, 'inside-paint@1'), stages, 2)).toEqual([]);
    const answer = {
      date: today,
      by: 'A. Verma',
      reason: 'Core test passed',
      skipped: ['slab-concrete@0'],
      cubeStrength: '8',
    };
    const signed = withCube({ cubeResults: { day28: '8' }, overrides: [answer] });
    expect(cubeAnswered(get(signed, 'slab-concrete@0'))).toBe(true);
    expect(stop(signed, 'prop-removal@0')).toBeNull();
    const changed = withCube({ cubeResults: { day28: '7' }, overrides: [answer] });
    expect(openLowCubes(changed)).toHaveLength(1);
    expect(stop(changed, 'prop-removal@0')).not.toBeNull();
  });
});

describe('going back a step', () => {
  it('undoes a start by mistake and keeps the ticks', () => {
    const [design] = createSiteStages(1);
    if (!design) throw new Error('No stage');
    const started: SiteStage = {
      ...design,
      status: 'in-progress',
      actualStart: today,
      progressPercent: 25,
      checksDone: ['soil-report'],
    };
    const back = undoStageStart(started);
    expect(back).toMatchObject({ status: 'not-started', progressPercent: 0 });
    expect(back.actualStart).toBeUndefined();
    expect(back.checksDone).toEqual(['soil-report']);
  });

  it('keeps the pour date when a pour is opened again', () => {
    const stages = upTo(['slab-concrete@0', 'design'], 1);
    const pour = reopenStage(get(stages, 'slab-concrete@0'));
    expect(pour).toMatchObject({ status: 'in-progress', actualFinish: '2027-01-01' });
    expect(undoStageStart(pour)).toBe(pour);
    expect(reopenStage(get(stages, 'design')).actualFinish).toBeUndefined();
  });
});

describe('one truth for the parts', () => {
  const row = (done: number, count: number) => ({ done, count }) as StageLinkedMemberRow;
  const all = { total: 9, pending: [] };
  it('never advises to finish when the list and 3D disagree', () => {
    expect(partsTruth({ status: 'in-progress' }, all, [row(14, 28)])).toBe('mismatch');
    expect(partsTruth({ status: 'in-progress' }, all, [row(28, 28)])).toBe('allDone');
    expect(partsTruth({ status: 'not-started' }, all, [])).toBe('ahead');
    expect(partsTruth({ status: 'done' }, all, [])).toBe('same');
  });
});
