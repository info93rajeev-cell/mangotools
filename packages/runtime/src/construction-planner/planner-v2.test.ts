import { createTestContext, executeOperation } from '@mangotools/core';
import { constructionPlannerV2 } from '@mangotools/engine-civil';
import { expect, it } from 'vitest';
import { exportProject, importProject } from './export.ts';
import { CURRENT_SCHEMA_VERSION } from './schemas.ts';

// #475. docs/construction-planner/test-house S-01, S-02 and S-03, both floors.
// S-04 supplies covers and method, but disagrees on slab thickness. Keep that query open.
const t = <T>(value: T) => ({ value, origin: 'typed' as const, confirmedByUser: true });
function member(
  id: string,
  memberType: string,
  count: number,
  cover: number,
  dimensions: Record<string, number>,
) {
  return {
    id,
    label: id,
    memberType,
    count: t(count),
    concreteGrade: t('M20'),
    steelGrade: t('Fe500'),
    clearCoverMm: t(cover),
    cuttingMethod: t('is2502-method-a'),
    is2502KFactor: t(3),
    ...Object.fromEntries(Object.entries(dimensions).map(([key, n]) => [key, t(n)])),
  };
}
const members = [
  ...[
    [4, 1200, 350, 10, 150],
    [4, 1500, 400, 12, 150],
    [1, 1800, 450, 12, 125],
  ].map(([count, lengthMm, depthMm, d, s], i) =>
    member('F' + (i + 1), 'footing', count, 50, {
      lengthMm,
      widthMm: lengthMm,
      depthMm,
      bottomMeshXBarDiameterMm: d,
      bottomMeshYBarDiameterMm: d,
      bottomMeshXSpacingMm: s,
      bottomMeshYSpacingMm: s,
    }),
  ),
  ...[
    [8, 230, 300, 6, 12],
    [8, 230, 380, 6, 16],
    [2, 300, 380, 8, 16],
  ].map(([count, widthMm, depthMm, mainBarCount, mainBarDiameterMm], i) =>
    member('C' + (i + 1), 'column', count, 40, {
      widthMm,
      depthMm,
      heightMm: 3000,
      mainBarDiameterMm,
      mainBarCount,
      tieDiameterMm: 8,
      tieSpacingMm: 150,
      tieHookAngle: 135,
    }),
  ),
  ...[
    [3270, 380, 12, 2, 150],
    [3770, 380, 12, 3, 150],
    [3770, 450, 12, 3, 150],
    [4270, 450, 16, 3, 125],
  ].map(([lengthMm, depthMm, topBarDiameterMm, bottomBarCount, stirrupSpacingMm], i) => ({
    ...member('B' + (i + 1), 'beam', 6, 25, {
      lengthMm,
      widthMm: 230,
      depthMm,
      topBarDiameterMm,
      topBarCount: 2,
      bottomBarDiameterMm: 16,
      bottomBarCount,
      stirrupDiameterMm: 8,
      stirrupSpacingMm,
      stirrupHookAngle: 135,
    }),
    hangerEnds: 'straight',
  })),
  ...[
    [3500, 4000],
    [4000, 4000],
    [3500, 4500],
    [4000, 4500],
  ].map(([lengthMm, widthMm], i) => ({
    ...member('S' + (i + 1), 'slab', 2, 20, {
      lengthMm,
      widthMm,
      thicknessMm: 125,
      mainBarDiameterMm: 10,
      mainBarSpacingMm: i === 3 ? 125 : 150,
      distBarDiameterMm: 8,
      distBarSpacingMm: 200,
    }),
    mainBarsRunAlong: 'length',
  })),
];

it('keeps the test house schedule, direction and query through a backup', async () => {
  const input = { projectId: 'house', projectName: 'Test', members };
  const r = await executeOperation(constructionPlannerV2, input, {}, createTestContext());
  if (!r.ok) throw Error(r.error.code);
  const { provenance, ...calculationOutput } = r.value;
  expect(Number(calculationOutput.totalConcreteVolumeM3).toFixed(3)).toBe('36.134');
  const s1 = calculationOutput.bbsItems.filter((b) => b.memberId === 'S1');
  expect(s1.map((b) => [b.group, b.totalBarCount, b.singleBarCuttingLengthMm])).toEqual([
    ['main', '56', '3625'],
    ['distribution', '38', '4125'],
  ]);
  const createdAt = '2026-12-22T00:00:00Z';
  const revision = {
    revisionNumber: 2,
    plannerVersion: 2 as const,
    createdAt,
    comment: 'Test',
    members: constructionPlannerV2.input.parse(input).members,
    calculationOutput,
    provenance,
    memberQueries: { S1: 'S-04 says 120 mm, schedule says 125 mm. Confirm.' },
  };
  const project = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    version: 1,
    id: 'house',
    name: 'Test',
    createdAt,
    updatedAt: createdAt,
    drawings: [],
    currentRevisionNumber: 2,
    revisions: [{ revisionNumber: 1, createdAt, comment: 'Original', members: [] }, revision],
  };
  const json = exportProject(project);
  const imported = importProject(json);
  if (imported.status !== 'success') throw Error('Expected restored project');
  expect(imported.project.revisions).toEqual(project.revisions);
  const broken = JSON.parse(json);
  delete broken.project.revisions[1].members.at(-1).mainBarsRunAlong;
  expect(() => importProject(JSON.stringify(broken))).toThrow();
});
