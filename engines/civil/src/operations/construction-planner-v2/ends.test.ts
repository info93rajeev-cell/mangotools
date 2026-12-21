import { createTestContext, executeOperation } from '@mangotools/core';
import { expect, it } from 'vitest';
import { constructionPlannerV2 } from './operation.ts';
import { plannerOutput } from './schema.ts';

const t = (value: unknown) => ({ value, origin: 'typed', confirmedByUser: true });
const common = {
  id: 'member',
  label: 'M',
  count: t(2),
  concreteGrade: t('M25'),
  steelGrade: t('Fe500'),
  clearCoverMm: t(25),
  widthMm: t(300),
  depthMm: t(400),
  cuttingMethod: t('site-practice-method-b'),
  methodBStirrupHookMm: t(75),
};
const methodA = {
  cuttingMethod: t('is2502-method-a'),
  is2502KFactor: t(3),
  methodBStirrupHookMm: undefined,
};
const beam = {
  ...common,
  memberType: 'beam',
  lengthMm: t(4000),
  topBarCount: t(2),
  topBarDiameterMm: t(12),
  bottomBarCount: t(3),
  bottomBarDiameterMm: t(16),
  stirrupSpacingMm: t(150),
  stirrupDiameterMm: t(8),
  stirrupHookAngle: t(135),
  hangerEnds: 'straight',
};
const column = {
  ...common,
  memberType: 'column',
  heightMm: t(3200),
  mainBarCount: t(4),
  mainBarDiameterMm: t(16),
  tieDiameterMm: t(8),
  tieSpacingMm: t(150),
  tieHookAngle: t(135),
};
const dowels = { count: t(4), diameterMm: t(12), lengthMm: t(1000), bend: 'l', legMm: t(200) };
const run = (member: unknown) =>
  executeOperation(
    constructionPlannerV2,
    { projectId: 'p', projectName: 'test', members: [member] },
    {},
    createTestContext(),
  );
async function plan(m: unknown) {
  const result = await run(m);
  if (!result.ok) throw Error(result.error.code);
  return plannerOutput.parse(result.value);
}

// #426. Clear span 3950, two 200 mm out-to-out legs with 2d or 4d deductions.
it.each([
  ['straight', 0, '3950'],
  ['l-both', 200, '4302'],
  ['u-both', 200, '4254'],
] as const)('cuts %s hanger ends', async (hangerEnds, leg, expected) => {
  const p = await plan({ ...beam, hangerEnds, topBarEndHookLengthMm: t(leg) });
  expect(p.bbsItems[0]).toMatchObject({
    group: 'top',
    endCondition: hangerEnds,
    singleBarCuttingLengthMm: expected,
    totalBarCount: '4',
  });
  expect(p.bbsItems).toEqual(p.members[0].rebarItems);
});

it('handles a straight Method A hanger without adding standard bends', async () => {
  const p = await plan({ ...beam, ...methodA });
  expect(p.bbsItems[0]).toMatchObject({
    calculatedCuttingLengthMm: '3950',
    shapeDetails: { shapeType: 'straight' },
  });
});

// IS 2502:1963 Table V A. R=36. 1000 + 200 - 18 - 12 = 1170 -> 1175. 8 x 1.175 x 0.888.
it('adds measured single-L dowels to every schedule and totals', async () => {
  const p = await plan({ ...column, ...methodA, dowels });
  expect(p.bbsItems[2]).toMatchObject({
    group: 'dowels',
    calculatedCuttingLengthMm: '1170',
    singleBarCuttingLengthMm: '1175',
    totalBarCount: '8',
    totalLengthM: '9.4',
    totalWeightKg: '8.3472',
    shapeDetails: { dimensionsMm: { internalRadius: '36' } },
  });
  expect(p.summaryByDiameter.find((s) => s.diameterMm === '12')?.totalWeightKg).toBe('8.3472');
  expect(p.totalRebarWeightKg).toBe(p.members[0].totalRebarWeightKg);
  expect(p.summaryByMemberType[0].totalRebarWeightKg).toBe(p.totalRebarWeightKg);
  expect((await plan(column)).bbsItems).toHaveLength(2);
});

it.each([
  ['straight', 0, '1000'],
  ['l', 200, '1176'],
  ['u', 200, '1152'],
] as const)('measures a %s dowel on site', async (bend, leg, expected) => {
  const p = await plan({ ...column, dowels: { ...dowels, bend, legMm: t(leg) } });
  expect(p.bbsItems[2].singleBarCuttingLengthMm).toBe(expected);
});

it.each([
  [{ ...beam, hangerEnds: 'l-both' }, 'topBarEndHookLengthMm'],
  [{ ...beam, topBarEndHookLengthMm: t(1) }, 'topBarEndHookLengthMm.value'],
  [{ ...beam, hangerEnds: 'u-both', topBarEndHookLengthMm: t(0) }, 'topBarEndHookLengthMm.value'],
  [{ ...column, dowels: { ...dowels, count: t(0) } }, 'dowels.count.value'],
  [{ ...column, dowels: { ...dowels, diameterMm: t(13) } }, 'dowels.diameterMm.value'],
  [{ ...column, dowels: { ...dowels, legMm: t(0) } }, 'dowels.legMm.value'],
  [{ ...column, methodBStirrupHookMm: undefined }, 'methodBStirrupHookMm'],
  [{ ...column, tieDiameterMm: t(13) }, 'tieDiameterMm.value'],
] as const)('rejects an invalid member at its precise field', async (m, path) => {
  expect(await run(m)).toMatchObject({ ok: false, error: { path: `members.0.${path}` } });
});

it.each([
  [{ ...column, ...methodA, dowels: { ...dowels, bend: 'u' } }, 'dowels.bend'],
  ...['l-both', 'u-both'].map((hangerEnds) => [
    { ...beam, ...methodA, hangerEnds, topBarEndHookLengthMm: t(200) },
    'topBarEndHookLengthMm.value',
  ]),
])('refuses unsupported measured Method A shapes', async (m, path) => {
  expect(await run(m)).toMatchObject({
    ok: false,
    error: { code: 'CIVIL_UNSUPPORTED_METHOD_A', path: `members.0.${path}` },
  });
});
