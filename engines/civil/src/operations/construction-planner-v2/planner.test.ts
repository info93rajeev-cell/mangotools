import { createTestContext, executeOperation } from '@mangotools/core';
import { expect, it } from 'vitest';
import { constructionPlanner } from '../construction-planner/operation.ts';
import { constructionPlannerV2 } from './operation.ts';
import { plannerOutput } from './schema.ts';

const t = (value: unknown) => ({ value, origin: 'typed', confirmedByUser: true });
const slab = {
  id: 's',
  label: 'S',
  memberType: 'slab',
  count: t(1),
  concreteGrade: t('M25'),
  steelGrade: t('Fe500'),
  clearCoverMm: t(20),
  cuttingMethod: t('is2502-method-a'),
  is2502KFactor: t(3),
  lengthMm: t(5000),
  widthMm: t(3000),
  thicknessMm: t(150),
  mainBarDiameterMm: t(10),
  distBarDiameterMm: t(8),
  mainBarSpacingMm: t(150),
  distBarSpacingMm: t(200),
};
const input = (member: unknown) => ({ projectId: 'p', projectName: 'Example', members: [member] });
const run = (fields: Record<string, unknown>) =>
  executeOperation(
    constructionPlannerV2,
    input({ ...slab, mainBarsRunAlong: 'width', ...fields }),
    {},
    createTestContext(),
  );

// #387, v1 example 7. 20 mm cover, B=75 mm per end, round upward to 25 mm.
it.each([
  ['width', '3125', '35', '5125', '16'],
  ['length', '5125', '21', '3125', '26'],
] as const)(
  'runs main bars along %s and distributes across the other axis',
  async (axis, main, count, dist, other) => {
    const result = await run({ mainBarsRunAlong: axis });
    expect(result).toMatchObject({
      ok: true,
      value: {
        members: [{ mainBarsRunAlong: axis }],
        notes: [
          'Independent engineer review required.',
          'Curtailed bars are not modelled; enter them as separate bar groups.',
        ],
        bbsItems: [
          { group: 'main', singleBarCuttingLengthMm: main, barsPerMember: count },
          { group: 'distribution', singleBarCuttingLengthMm: dist, barsPerMember: other },
        ],
      },
    });
    if (result.ok) expect(plannerOutput.parse(result.value).working).toHaveLength(2);
  },
);
it('preserves the v1 default and makes direction mandatory even for square slabs', async () => {
  expect(
    await executeOperation(constructionPlanner, input(slab), {}, createTestContext()),
  ).toMatchObject({
    ok: true,
    value: {
      bbsItems: [{ singleBarCuttingLengthMm: '3125' }, { singleBarCuttingLengthMm: '5125' }],
    },
  });
  const square = { lengthMm: t(3000) };
  expect(await run({ ...square, mainBarsRunAlong: undefined })).toMatchObject({
    ok: false,
    error: { path: 'members.0.mainBarsRunAlong' },
  });
  for (const axis of ['width', 'length'])
    expect(await run({ ...square, mainBarsRunAlong: t(axis) })).toMatchObject({
      ok: true,
      value: { bbsItems: [{ barsPerMember: '21' }, { barsPerMember: '16' }] },
    });
});
it('warns only above the perpendicular clear span', async () => {
  const a = await run({ mainBarSpacingMm: t(2961), mainBarsRunAlong: 'length' });
  expect(a).toMatchObject({
    ok: true,
    warnings: expect.arrayContaining([
      {
        code: 'CIVIL_SPACING_EXCEEDS_CLEAR',
        messageKey: 'errors.CIVIL_SPACING_EXCEEDS_CLEAR',
        path: 'members.0.mainBarSpacingMm.value',
      },
    ]),
  });
  const b = await run({ mainBarSpacingMm: t(2960), mainBarsRunAlong: 'length' });
  if (!b.ok) throw Error(b.error.code);
  expect(b.warnings.map((w) => w.code)).not.toContain('CIVIL_SPACING_EXCEEDS_CLEAR');
});
it.each([
  [{ mainBarDiameterMm: t(13) }, 'mainBarDiameterMm.value'],
  [{ distBarDiameterMm: t(13) }, 'distBarDiameterMm.value'],
  [{ clearCoverMm: t(75) }, 'clearCoverMm.value'],
  [{ clearCoverMm: t(76) }, 'clearCoverMm.value'],
  [{ count: t(1.5) }, 'count.value'],
  [{ lengthMm: t(0) }, 'lengthMm.value'],
  [{ widthMm: t(-1) }, 'widthMm.value'],
  [{ mainBarSpacingMm: t(0) }, 'mainBarSpacingMm.value'],
  [{ distBarSpacingMm: t(-1) }, 'distBarSpacingMm.value'],
  [{ is2502KFactor: undefined }, 'is2502KFactor'],
  [{ is2502KFactor: t(5) }, 'is2502KFactor.value'],
  [{ mainBarEndBendLegMm: t(150) }, 'mainBarEndBendLegMm.value'],
  [{ lengthMm: { ...t(5000), confirmedByUser: false } }, 'lengthMm.confirmedByUser'],
] as const)('rejects %o with an indexed error', async (fields, path) => {
  expect(await run(fields)).toMatchObject({ ok: false, error: { path: `members.0.${path}` } });
});
