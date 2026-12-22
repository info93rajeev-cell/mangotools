import { add, compare, div, mul, sub, toFixedString } from '@mangotools/engine-numeric';
import type { ProgressInput, Totals } from './schema.ts';

// Divide only after multiplying. Numeric division keeps 20 places, so compare the
// candidate with its exact half-unit boundary to avoid double rounding near a tie.
function share(total: string, done: number, count: number, places: 2 | 3) {
  const numerator = mul(total, String(done));
  const denominator = String(count);
  const value = div(numerator, denominator, places);
  const half = places === 3 ? '0.0005' : '0.005';
  const below = compare(numerator, mul(sub(value, half), denominator)) < 0;
  return toFixedString(below ? sub(value, add(half, half)) : value, places);
}

export function percent(done: number, count: number) {
  return count === 0 ? '0.00' : share('100', done, count, 2);
}

function material(total: string, done: number, count: number) {
  const completed = share(total, done, count, 3);
  const remaining = toFixedString(sub(toFixedString(total, 3), completed), 3);
  return { completed, remaining };
}

export function progress(member: ProgressInput['members'][number], done: number) {
  const { memberId, stageId = 'unassigned', count, concreteM3, steelKg } = member;
  const concrete = material(concreteM3, done, count);
  const steel = material(steelKg, done, count);
  return {
    memberId,
    stageId,
    count,
    done,
    remaining: count - done,
    percent: percent(done, count),
    concreteDoneM3: concrete.completed,
    concreteRemainingM3: concrete.remaining,
    steelDoneKg: steel.completed,
    steelRemainingKg: steel.remaining,
  };
}

export function emptyTotals(): Totals {
  return {
    count: 0,
    done: 0,
    remaining: 0,
    percent: '0.00',
    concreteDoneM3: '0.000',
    concreteRemainingM3: '0.000',
    steelDoneKg: '0.000',
    steelRemainingKg: '0.000',
  };
}

const measures = [
  'concreteDoneM3',
  'concreteRemainingM3',
  'steelDoneKg',
  'steelRemainingKg',
] as const;

// Each member can use different quantities per piece. Sum the displayed rows and
// calculate completion from piece counts, not from the individual percentages.
export function includeMember(total: Totals, row: Totals) {
  total.count += row.count;
  total.done += row.done;
  total.remaining += row.remaining;
  for (const field of measures) total[field] = toFixedString(add(total[field], row[field]), 3);
}
