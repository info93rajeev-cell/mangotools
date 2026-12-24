import { existsSync, readFileSync } from 'node:fs';
import { createTestContext, executeOperation } from '@mangotools/core';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { siteSchedule } from './operation.ts';
import { scheduleOutput } from './schema.ts';
import { type Stage, stages } from './template.ts';

const file = 'docs/construction-planner/site-stage-template.yaml';
// While #440 is pending, use the local copy of the planning branch if supplied.
const source = existsSync(file) ? file : 'node_modules/site-stage-template.yaml';
it.skipIf(!existsSync(source))('mirrors the stage YAML without UI text', () => {
  const data: { stages: Stage[] } = parse(readFileSync(source, 'utf8'));
  expect(stages).toEqual(
    data.stages.map(({ id, phase, each, days, after, hold = false, tradePlan }) => ({
      id,
      phase,
      each,
      days,
      after,
      hold,
      ...(tradePlan ? { tradePlan } : {}),
    })),
  );
});

const run = (input: unknown) => executeOperation(siteSchedule, input, {}, createTestContext());
async function plan(input: unknown) {
  const result = await run(input);
  if (!result.ok) throw Error(result.error.code);
  return scheduleOutput.parse(result.value);
}

describe('CP-2 independent examples from TASK-CP-ENGINES', () => {
  it.each([
    [1, 26, 200],
    [2, 38, 220],
    [3, 50, 240],
  ])('expands %i storeys', async (storeys, count, days) => {
    const p = await plan({ storeys });
    expect(p.items).toHaveLength(count);
    expect(p).toMatchObject({ baselineTotalDays: days, forecastTotalDays: days, delayDays: 0 });
  });
  it.each([
    [1, 'slab-concrete@0', 106, 107],
    [1, 'prop-removal@0', 121, 122],
    [1, 'outside-paint', 172, 179],
    [1, 'final-handover', 195, 200],
    [2, 'columns@1', 110, 115],
    [2, 'prop-removal@1', 141, 142],
    [2, 'outside-plaster', 161, 171],
    [2, 'fittings@1', 211, 215],
    [2, 'final-handover', 215, 220],
  ] as const)('positions %i / %s', async (storeys, id, start, finish) => {
    const p = await plan({ storeys });
    expect(p.items.find((i) => i.id === id)).toMatchObject({
      baselineStart: start,
      baselineFinish: finish,
      forecastStart: start,
      forecastFinish: finish,
    });
  });
});

it('propagates waits through all floors and includes only zero slack stages', async () => {
  const { items } = await plan({ storeys: 60 });
  expect(items).toHaveLength(734);
  expect(items.find((i) => i.id === 'columns@59')).toMatchObject({
    floor: 59,
    hold: true,
    critical: true,
  });
  expect(items.find((i) => i.id === 'outside-plaster')?.waitingFor).toHaveLength(60);
  expect(items.find((i) => i.id === 'roof-waterproofing')).toMatchObject({
    waitingFor: ['prop-removal@59'],
    critical: false,
  });
  expect(items.find((i) => i.id === 'fittings@0')?.critical).toBe(false);
});

it('keeps baseline separate from late or completed work and waits for today', async () => {
  const p = await plan({
    storeys: 1,
    today: 60,
    actuals: { design: { finishDay: 25 }, approvals: { startDay: 25 } },
  });
  expect(p).toMatchObject({ baselineTotalDays: 200, forecastTotalDays: 209, delayDays: 9 });
  expect(p.items[1]).toMatchObject({ forecastStart: 25, forecastFinish: 60, critical: true });
  expect(p.items[2]).toMatchObject({ forecastStart: 60, waitingFor: ['approvals'] });
  const late = await plan({ storeys: 1, today: 12, overrides: { design: 0 } });
  expect(late).toMatchObject({ baselineTotalDays: 179, forecastTotalDays: 191, delayDays: 12 });
});

it('respects wait expiry and changes the critical path when durations change', async () => {
  const p = await plan({
    storeys: 1,
    today: 90,
    actuals: { 'slab-concrete@0': { finishDay: 80 } },
    overrides: { 'outside-paint': 50 },
  });
  expect(p.items.find((i) => i.id === 'prop-removal@0')).toMatchObject({
    forecastStart: 94,
    waitingFor: ['slab-concrete@0'],
  });
  expect(p.items.find((i) => i.id === 'outside-paint')?.critical).toBe(true);
  expect(p.items.find((i) => i.id === 'fittings@0')?.critical).toBe(false);
});

it.each([
  [{ storeys: 0 }, 'storeys'],
  [{ storeys: 61 }, 'storeys'],
  [{ today: 0.5 }, 'today'],
  [{ overrides: { design: -1 } }, 'overrides.design'],
  [{ actuals: { design: { startDay: -1 } } }, 'actuals.design.startDay'],
  [{ actuals: { design: { startDay: 3, finishDay: 2 } } }, 'actuals.design.finishDay'],
  [{ overrides: { 'columns@1': 2 } }, 'overrides.columns@1'],
  [{ actuals: { unknown: {} } }, 'actuals.unknown'],
] as const)('returns a typed error for %o', async (data, path) => {
  expect(await run({ storeys: 1, ...data })).toMatchObject({ ok: false, error: { path } });
});

it('replaces the prop-removal wait for just one item without changing defaults (#444)', async () => {
  const id = 'prop-removal@0';
  const p = await plan({ storeys: 1, waitOverrides: { [id]: 21 } });
  expect(p.items.find((row) => row.id === id)).toMatchObject({
    baselineStart: 128,
    baselineFinish: 129,
    forecastStart: 128,
    forecastFinish: 129,
    critical: true,
  });
  expect(p).toMatchObject({ baselineTotalDays: 207, forecastTotalDays: 207 });
  const unchanged = await plan({ storeys: 1 });
  expect(unchanged.items.find((row) => row.id === id)).toMatchObject({
    baselineStart: 121,
    baselineFinish: 122,
  });
});

it('uses the override on every incoming edge and handles an explicit zero', async () => {
  const p = await plan({ storeys: 2, waitOverrides: { 'final-handover': 5, 'columns@1': 0 } });
  expect(p.items.find((i) => i.id === 'columns@1')).toMatchObject({
    baselineStart: 107,
    forecastStart: 107,
  });
  expect(p.items.find((i) => i.id === 'final-handover')).toMatchObject({
    baselineStart: 217,
    forecastStart: 217,
  });
});

it('uses recorded finishes and the replacement lag for waiting and forecast dates', async () => {
  const options = {
    storeys: 1,
    waitOverrides: { 'prop-removal@0': 21 },
    actuals: { 'slab-concrete@0': { finishDay: 110 } },
  };
  const before = await plan({ ...options, today: 130 });
  const after = await plan({ ...options, today: 131 });
  const id = 'prop-removal@0';
  expect(before.items.find((i) => i.id === id)).toMatchObject({
    baselineStart: 128,
    forecastStart: 131,
    waitingFor: ['slab-concrete@0'],
  });
  expect(after.items.find((i) => i.id === id)?.waitingFor).toEqual([]);
});

it.each([
  ['columns@1', 2],
  ['unknown', 1],
  ['design', -1],
  ['approvals', 1.5],
] as const)('rejects invalid wait %s / %i', async (id, days) => {
  expect(await run({ storeys: 1, waitOverrides: { [id]: days } })).toMatchObject({
    ok: false,
    error: { path: 'waitOverrides.' + id },
  });
});

it('keeps ground-floor props until the slab above has had its full wait', async () => {
  const find = (p: Awaited<ReturnType<typeof plan>>, id: string) =>
    p.items.find((i) => i.id === id);
  const p = await plan({ storeys: 2, propsStayForSlabAbove: true });
  const upperCast = find(p, 'slab-concrete@1')?.baselineFinish ?? 0;
  expect(find(p, 'prop-removal@0')?.baselineStart).toBe(upperCast + 14);
  expect(find(p, 'prop-removal@1')?.baselineStart).toBe(upperCast + 14);
  const single = await plan({ storeys: 1, propsStayForSlabAbove: true });
  expect(find(single, 'prop-removal@0')?.baselineStart).toBe(121);
});

it('adds the wiring stage and its order only to a plan that asks for it', async () => {
  const old = await plan({ storeys: 2 });
  const p = await plan({ storeys: 2, tradePlan: true });
  const at = (rows: typeof p, id: string) => rows.items.find((i) => i.id === id);
  expect(at(old, 'wiring@0')).toBeUndefined();
  expect(at(old, 'outside-works')?.hold).toBe(false);
  expect(p.items).toHaveLength(old.items.length + 2);
  const plasterEnd = at(p, 'inside-plaster@0')?.baselineFinish ?? 0;
  expect(at(p, 'wiring@0')).toMatchObject({ hold: true, baselineStart: plasterEnd + 7 });
  expect(at(p, 'inside-paint@0')?.waitingFor).toContain('wiring@0');
  expect(at(p, 'roof-waterproofing')?.waitingFor).toEqual(['prop-removal@1', 'brickwork@1']);
  expect(at(p, 'roof-waterproofing')?.baselineStart).toBe(at(p, 'brickwork@1')?.baselineFinish);
  expect(at(p, 'fittings@0')?.waitingFor).toContain('outside-works');
  expect([at(p, 'backfill')?.hold, at(p, 'outside-works')?.hold]).toEqual([true, true]);
});
