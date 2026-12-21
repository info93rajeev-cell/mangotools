import { existsSync, readFileSync } from 'node:fs';
import { createTestContext, executeOperation } from '@mangotools/core';
import { add, toFixedString } from '@mangotools/engine-numeric';
import { expect, it } from 'vitest';
import { parse } from 'yaml';
import { messages } from '../../errors.ts';
import { homePlan, shares } from './operation.ts';
import { homeOutput } from './schema.ts';

const file = 'docs/construction-planner/site-stage-template.yaml';
const source = existsSync(file) ? file : 'node_modules/site-stage-template.yaml';
it.skipIf(!existsSync(source))('uses the phase shares in template order', () => {
  const data: { phases: { id: string; budgetSharePercent: number }[] } = parse(
    readFileSync(source, 'utf8'),
  );
  expect(Object.entries(shares)).toEqual(
    data.phases.map((p) => [p.id, String(p.budgetSharePercent)]),
  );
});

function run(changes: Record<string, unknown>) {
  return executeOperation(
    homePlan,
    { builtUpAreaSqFtPerFloor: '1000', storeys: 2, ...changes },
    {},
    createTestContext(),
  );
}
async function plan(input: Record<string, unknown>) {
  const result = await run(input);
  if (!result.ok) throw Error(result.error.code);
  expect(result.warnings.map((w) => messages[w.code])).toEqual([
    'first budget talk only; not an order quantity',
  ]);
  return homeOutput.parse(result.value);
}

it('returns exact quantities and no invented rates or budget', async () => {
  const p = await plan({});
  expect(p.totalAreaSqFt).toBe('2000');
  expect(p.ranges).toEqual({
    cement: { unit: '50 kg bag', low: '700', high: '1000' },
    steel: { unit: 'kg', low: '6000', high: '9000' },
    sand: { unit: 'cft', low: '2400', high: '4400' },
    aggregate: { unit: 'cft', low: '2400', high: '4000' },
    bricks: { unit: 'nos', low: '10000', high: '20000' },
  });
  expect(p).not.toHaveProperty('budgetByPhase');
});

it('prices only supplied materials at full precision and rounds half up once', async () => {
  const p = await plan({
    builtUpAreaSqFtPerFloor: '0.1',
    storeys: 1,
    rates: { cement: '1', steel: '0' },
  });
  expect(p.ranges.cement).toEqual({
    unit: '50 kg bag',
    low: '0.035',
    high: '0.05',
    cost: { low: '0.04', high: '0.05' },
  });
  expect(p.ranges.steel.cost).toEqual({ low: '0.00', high: '0.00' });
  expect(p.ranges.bricks).not.toHaveProperty('cost');
});

it('allocates the remainder to finishing even with a trailing zero share', async () => {
  expect((await plan({ totalBudget: '0.04' })).budgetByPhase).toEqual({
    prepare: '0.00',
    foundation: '0.01',
    structure: '0.01',
    walls: '0.01',
    finishing: '0.01',
    handover: '0.00',
  });
});

it.each(['0', '0.01', '1.10', '5000000', '999999999999.99'])(
  'reconciles all phases for %s',
  async (totalBudget) => {
    const result = await plan({ totalBudget, storeys: 60 });
    const total = Object.values(result.budgetByPhase ?? {}).reduce(add, '0');
    expect(total).toBe(add(totalBudget, '0'));
    expect(toFixedString(total, 2)).toBe(toFixedString(totalBudget, 2));
  },
);

it.each([
  [{ storeys: 0 }, 'storeys'],
  [{ storeys: 1.5 }, 'storeys'],
  [{ storeys: 61 }, 'storeys'],
  [{ builtUpAreaSqFtPerFloor: '0' }, 'builtUpAreaSqFtPerFloor'],
  [{ builtUpAreaSqFtPerFloor: '-15' }, 'builtUpAreaSqFtPerFloor'],
  [{ rates: { cement: '-1' } }, 'rates.cement'],
  [{ rates: { timber: '1' } }, 'rates.timber'],
  [{ totalBudget: '100.001' }, 'totalBudget'],
] as const)('identifies invalid fields for %o', async (input, path) => {
  expect(await run(input)).toMatchObject({ ok: false, error: { path } });
});
