import { defineOperation, err, ok, type WorkingStep, warning } from '@mangotools/core';
import { div, isZero, mul, sub, toFixedString } from '@mangotools/engine-numeric';
import { z } from 'zod';
import { type HomeInput, type HomeOutput, homeInput, homeOutput } from './schema.ts';

// TASK-CP-ENGINES.md CP-4. Early discussion quantities per square foot of total area.
const materials = {
  cement: { unit: '50 kg bag', low: '0.35', high: '0.50' },
  steel: { unit: 'kg', low: '3.0', high: '4.5' },
  sand: { unit: 'cft', low: '1.2', high: '2.2' },
  aggregate: { unit: 'cft', low: '1.2', high: '2.0' },
  bricks: { unit: 'nos', low: '5', high: '10' },
} as const;

// docs/construction-planner/site-stage-template.yaml, in template order.
export const shares = {
  prepare: '0',
  foundation: '15',
  structure: '25',
  walls: '20',
  finishing: '40',
  handover: '0',
} as const;
type Phase = keyof typeof shares;
type Material = keyof typeof materials;

function allocate(total: string, working: WorkingStep[]) {
  const phases = Object.keys(shares) as Phase[];
  const last = phases.findLast((key) => !isZero(shares[key]));
  const amounts: NonNullable<HomeOutput['budgetByPhase']> = {
    prepare: '0.00',
    foundation: '0.00',
    structure: '0.00',
    walls: '0.00',
    finishing: '0.00',
    handover: '0.00',
  };
  let remaining = total;
  for (const key of phases) {
    const percent = shares[key];
    const raw = key === last ? remaining : div(mul(total, percent), '100');
    amounts[key] = toFixedString(raw, 2);
    working.push({
      ref: `budgetByPhase.${key}`,
      formulaKey: key === last ? 'homePlan.remainder' : 'homePlan.share',
      variables: { total, percent, remaining },
      result: amounts[key],
    });
    remaining = sub(remaining, amounts[key]);
  }
  return amounts;
}

function quantities(area: string, rates: HomeInput['rates'], working: WorkingStep[]) {
  function range(key: Material) {
    const spec = materials[key];
    const low = mul(area, spec.low);
    const high = mul(area, spec.high);
    const rate = rates?.[key];
    for (const bound of ['low', 'high'] as const) {
      working.push({
        ref: `ranges.${key}.${bound}`,
        formulaKey: 'homePlan.quantity',
        variables: { area, perSqFt: spec[bound] },
        result: bound === 'low' ? low : high,
      });
    }
    const base = { unit: spec.unit, low, high };
    if (rate === undefined) return base;
    const cost = { low: toFixedString(mul(low, rate), 2), high: toFixedString(mul(high, rate), 2) };
    return { ...base, cost };
  }
  return {
    cement: range('cement'),
    steel: range('steel'),
    sand: range('sand'),
    aggregate: range('aggregate'),
    bricks: range('bricks'),
  };
}

function calculate(input: HomeInput) {
  const { builtUpAreaSqFtPerFloor: area, storeys, totalBudget, rates } = input;
  if (isZero(area)) return err('ESTIMATE_AREA_ZERO', { path: 'builtUpAreaSqFtPerFloor' });
  for (const key of Object.keys(rates ?? {})) {
    if (!Object.hasOwn(materials, key))
      return err('ESTIMATE_UNKNOWN_MATERIAL', { path: `rates.${key}` });
  }
  const totalAreaSqFt = mul(area, String(storeys));
  const working: WorkingStep[] = [
    {
      ref: 'totalAreaSqFt',
      formulaKey: 'homePlan.totalArea',
      variables: { area, storeys: String(storeys) },
      result: totalAreaSqFt,
    },
  ];
  const ranges = quantities(totalAreaSqFt, rates, working);
  const budget = totalBudget === undefined ? {} : { budgetByPhase: allocate(totalBudget, working) };
  return ok({ totalAreaSqFt, ranges, ...budget, working }, [warning('ESTIMATE_BUDGET_TALK_ONLY')]);
}

export const homePlan = defineOperation({
  id: 'estimate.home.plan',
  major: 1,
  title: 'First home budget',
  summary: 'Estimate material ranges and a phase budget from the area and number of storeys.',
  input: homeInput,
  params: z.strictObject({}),
  output: homeOutput,
  errors: ['ESTIMATE_AREA_ZERO', 'ESTIMATE_UNKNOWN_MATERIAL'],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: calculate,
});
