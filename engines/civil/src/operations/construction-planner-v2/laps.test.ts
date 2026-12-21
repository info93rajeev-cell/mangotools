import { createTestContext, executeOperation } from '@mangotools/core';
import { add, sub } from '@mangotools/engine-numeric';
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
  if (!result.ok) throw Error(`${result.error.code} at ${result.error.path}`);
  return plannerOutput.parse(result.value);
}

const lap = { count: t(2), lengthMm: t(300) };
// #427. Four 12 mm bars, each with 600 mm of explicit laps: +2.4 m and +2.1312 kg.
it('counts physical laps once across all members, rows, and summaries', async () => {
  const old = await plan(beam);
  const p = await plan({ ...beam, laps: { top: lap } });
  expect(p.bbsItems[0]).toMatchObject({
    singleBarCuttingLengthMm: '4550',
    totalLengthM: '18.2',
    totalWeightKg: '16.1616',
    lap: {
      count: '2',
      lengthMm: '300',
      addedLengthPerBarMm: '600',
      baseCalculatedCutMm: '3950',
      totalLengthM: '2.4',
      totalWeightKg: '2.1312',
      specifiedWeightChangeKg: '2.1312',
    },
  });
  expect(p.bbsItems.slice(1)).toEqual(old.bbsItems.slice(1));
  expect(sub(p.totalRebarWeightKg, old.totalRebarWeightKg)).toBe('2.1312');
  expect(p.summaryByDiameter.find((d) => d.diameterMm === '12')?.totalWeightKg).toBe('16.1616');
  expect(p.totalRebarWeightKg).toBe(p.summaryByMemberType[0].totalRebarWeightKg);
  expect(p.members[0].rebarItems).toEqual(p.bbsItems);
});

// Table V A: calculated 1170, specified 1175. Five extra mm reach 1175 exactly.
it('adds laps before Method A rounding and shows the resulting weight difference', async () => {
  const p = await plan({
    ...column,
    ...methodA,
    dowels,
    laps: { dowels: { count: t(1), lengthMm: t(5) } },
  });
  expect(p.bbsItems[2]).toMatchObject({
    singleBarCuttingLengthMm: '1175',
    totalWeightKg: '8.3472',
    lap: {
      baseCalculatedCutMm: '1170',
      totalLengthM: '0.04',
      totalWeightKg: '0.03552',
      specifiedWeightChangeKg: '0',
    },
  });
});

const { methodBStirrupHookMm: _hook, ...baseFooting } = common;
const mesh = {
  ...baseFooting,
  memberType: 'footing',
  lengthMm: t(800),
  bottomMeshXBarDiameterMm: t(10),
  bottomMeshYBarDiameterMm: t(12),
  bottomMeshXSpacingMm: t(200),
  bottomMeshYSpacingMm: t(150),
  bendLegHeightMm: t(100),
};
const slab = {
  id: 's',
  label: 'S',
  memberType: 'slab',
  count: t(1),
  concreteGrade: t('M25'),
  steelGrade: t('Fe500'),
  clearCoverMm: t(20),
  cuttingMethod: methodA.cuttingMethod,
  is2502KFactor: methodA.is2502KFactor,
  mainBarsRunAlong: 'length',
  lengthMm: t(5000),
  widthMm: t(3000),
  thicknessMm: t(150),
  mainBarDiameterMm: t(10),
  distBarDiameterMm: t(8),
  mainBarSpacingMm: t(150),
  distBarSpacingMm: t(200),
};
it.each([
  [mesh, ['bottomMeshX', 'bottomMeshY']],
  [
    {
      ...mesh,
      cuttingMethod: methodA.cuttingMethod,
      is2502KFactor: methodA.is2502KFactor,
      bendLegHeightMm: t(0),
    },
    ['bottomMeshX', 'bottomMeshY'],
  ],
  [beam, ['top', 'bottom', 'stirrups']],
  [{ ...column, dowels }, ['main', 'ties', 'dowels']],
  [{ ...column, ...methodA, dowels }, ['main', 'ties', 'dowels']],
  [slab, ['main', 'distribution']],
] as const)('assigns a lap to every available group', async (member, groups) => {
  const laps = Object.fromEntries(groups.map((id) => [id, lap]));
  const old = await plan(member);
  const p = await plan({ ...member, laps });
  expect(p.bbsItems.map((b) => b.group)).toEqual(groups);
  for (const [i, row] of p.bbsItems.entries()) {
    expect(row.lap?.addedLengthPerBarMm).toBe('600');
    expect(row.calculatedCuttingLengthMm).toBe(
      add(old.bbsItems[i].calculatedCuttingLengthMm, '600'),
    );
  }
});

it.each([
  [{ top: { count: t(1) } }, 'top.lengthMm'],
  [{ top: { lengthMm: t(20) } }, 'top.count'],
  [{ top: { ...lap, count: t(1.2) } }, 'top.count.value'],
  [{ top: { ...lap, lengthMm: t(0) } }, 'top.lengthMm.value'],
  [{ ties: lap }, 'ties'],
  [{ unknown: lap }, 'unknown'],
] as const)('rejects invalid laps %o at the correct path', async (laps, path) => {
  expect(await run({ ...beam, laps })).toMatchObject({
    ok: false,
    error: { path: `members.0.laps.${path}` },
  });
});
it('refuses absent dowels and a second source of column laps', async () => {
  expect(await run({ ...column, laps: { dowels: lap } })).toMatchObject({
    ok: false,
    error: { path: 'members.0.laps.dowels' },
  });
  expect(
    await run({ ...column, mainBarLapOrEndExtensionMm: t(500), laps: { main: lap } }),
  ).toMatchObject({ ok: false, error: { path: 'members.0.mainBarLapOrEndExtensionMm.value' } });
});
