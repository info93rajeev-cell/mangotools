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
    data.stages.map(({ id, phase, each, days, after, hold = false }) => ({
      id,
      phase,
      each,
      days,
      after,
      hold,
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
