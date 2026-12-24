import { createTestContext, executeOperation } from '@mangotools/core';
import { expect, it } from 'vitest';
import { engine, siteMemberProgress } from '../../index.ts';
import { memberProgressOutput } from './schema.ts';

const c1 = { memberId: 'C1', stageId: 'columns@0', count: 12, concreteM3: '4.200', steelKg: '630' };
const c2 = { ...c1, memberId: 'C2', count: '3', concreteM3: '9', steelKg: '300' };
const beam = { memberId: 'B1', count: 5, concreteM3: '1.5', steelKg: '75' };
const run = (members: unknown[], done: unknown[] = []) =>
  executeOperation(siteMemberProgress, { members, done }, {}, createTestContext());

async function calculate(members: unknown[], done: unknown[] = []) {
  const r = await run(members, done);
  if (!r.ok) throw Error(r.error.code);
  return { ...memberProgressOutput.parse(r.value), warnings: r.warnings };
}

it('registers exactly one v1 and leaves the ledger and schedule registered', () => {
  const ids = engine.operations.map((op) => `${op.id}@${op.major}`);
  expect(ids.filter((id) => id === 'estimate.site.member-progress@1')).toHaveLength(1);
  expect(ids).toEqual(
    expect.arrayContaining(['estimate.site.ledger@1', 'estimate.site.schedule@1']),
  );
});

it('groups interleaved entries by member and weights percentages by pieces', async () => {
  const p = await calculate(
    [c1, beam, c2],
    [
      { memberId: 'C1', count: 5 },
      { memberId: 'C2', count: 1 },
      { memberId: 'C1', count: 3 },
    ],
  );
  expect(p.warnings).toEqual([]);
  expect(p.members.map((m) => m.memberId)).toEqual(['C1', 'B1', 'C2']);
  expect(p.stages).toMatchObject([
    {
      stageId: 'columns@0',
      count: 15,
      done: 9,
      remaining: 6,
      percent: '60.00',
      concreteDoneM3: '5.800',
      concreteRemainingM3: '7.400',
      steelDoneKg: '520.000',
      steelRemainingKg: '410.000',
    },
    {
      stageId: 'unassigned',
      count: 5,
      done: 0,
      remaining: 5,
      percent: '0.00',
      concreteRemainingM3: '1.500',
      steelRemainingKg: '75.000',
    },
  ]);
  expect(p.overall).toEqual({
    count: 20,
    done: 9,
    remaining: 11,
    percent: '45.00',
    concreteDoneM3: '5.800',
    concreteRemainingM3: '8.900',
    steelDoneKg: '520.000',
    steelRemainingKg: '485.000',
  });
  expect(p.working).toContainEqual(
    expect.objectContaining({ ref: 'overall.percent', result: '45.00' }),
  );
});

it('does not let excess entries complete other members or expose labels', async () => {
  const p = await calculate(
    [c1, c2],
    [
      { memberId: 'C1', count: 12 },
      { memberId: 'C1', count: 1 },
      { memberId: 'C1', count: 8 },
    ],
  );
  expect(p.warnings).toEqual([
    {
      code: 'ESTIMATE_EXCESS_PROGRESS',
      messageKey: 'errors.ESTIMATE_EXCESS_PROGRESS',
      path: 'done.1.count',
    },
  ]);
  expect(p.members[0]).toMatchObject({
    done: 12,
    remaining: 0,
    percent: '100.00',
    concreteDoneM3: '4.200',
    concreteRemainingM3: '0.000',
    steelRemainingKg: '0.000',
  });
  expect(p.overall).toMatchObject({
    done: 12,
    remaining: 3,
    percent: '80.00',
    concreteRemainingM3: '9.000',
    steelRemainingKg: '300.000',
  });
});

it('rounds completed shares half up once and reconciles remaining to the rounded total', async () => {
  const p = await calculate(
    [{ ...beam, count: 2, concreteM3: '1.0008', steelKg: '2.001' }],
    [{ memberId: 'B1', count: '1' }],
  );
  expect(p.overall).toMatchObject({
    concreteDoneM3: '0.500',
    concreteRemainingM3: '0.501',
    steelDoneKg: '1.001',
    steelRemainingKg: '1.000',
  });
});
it('distinguishes exact ties from decimal strings immediately below a tie', async () => {
  const p = await calculate(
    [{ ...beam, count: 2, concreteM3: '0.000999999999999999999999', steelKg: '0.001' }],
    [{ memberId: 'B1', count: 1 }],
  );
  expect(p.overall).toMatchObject({
    concreteDoneM3: '0.000',
    concreteRemainingM3: '0.001',
    steelDoneKg: '0.001',
    steelRemainingKg: '0.000',
  });
});
it('keeps rounded rows additive across stages and handles a half-percent-unit tie', async () => {
  const tiny = { ...c1, count: 32, concreteM3: '0.016', steelKg: '0' };
  const p = await calculate(
    [tiny, { ...tiny, memberId: 'C2', stageId: 'columns@1' }],
    [
      { memberId: 'C1', count: 1 },
      { memberId: 'C2', count: 1 },
    ],
  );
  expect(p.stages.map((s) => s.percent)).toEqual(['3.13', '3.13']);
  expect(p.overall).toMatchObject({
    concreteDoneM3: '0.002',
    concreteRemainingM3: '0.030',
    percent: '3.13',
  });
});

it('returns zero totals for an empty project', async () => {
  expect(await calculate([])).toMatchObject({
    members: [],
    stages: [],
    warnings: [],
    overall: {
      count: 0,
      done: 0,
      remaining: 0,
      percent: '0.00',
      concreteDoneM3: '0.000',
      steelRemainingKg: '0.000',
    },
  });
});

it.each([
  [[c1, c1], [], 'members.1.memberId', 'ESTIMATE_DUPLICATE_ID'],
  [[c1], [{ memberId: 'missing', count: 1 }], 'done.0.memberId', 'ESTIMATE_UNKNOWN_MEMBER'],
  [
    [{ ...c1, count: Number.MAX_SAFE_INTEGER }, beam],
    [],
    'members.1.count',
    'ESTIMATE_PROGRESS_COUNT_LIMIT',
  ],
  [[{ ...c1, count: 0 }], [], 'members.0.count', 'INVALID_INPUT'],
  [[{ ...c1, count: '1.5' }], [], 'members.0.count', 'INVALID_INPUT'],
  [[{ ...c1, concreteM3: '-1' }], [], 'members.0.concreteM3', 'INVALID_INPUT'],
  [[{ ...c1, steelKg: '1e3' }], [], 'members.0.steelKg', 'INVALID_INPUT'],
  [[{ ...c1, steelKg: 12 }], [], 'members.0.steelKg', 'INVALID_INPUT'],
  [[c1], [{ memberId: 'C1', count: -1 }], 'done.0.count', 'INVALID_INPUT'],
  [[c1], [{ memberId: 'C1', count: 0 }], 'done.0.count', 'INVALID_INPUT'],
  [[c1], [{ memberId: 'C1', count: 1.2 }], 'done.0.count', 'INVALID_INPUT'],
] as const)('rejects bad inputs at precise paths', async (members, done, path, code) => {
  expect(await run([...members], [...done])).toMatchObject({ ok: false, error: { code, path } });
});
