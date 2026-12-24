import type { SavedBar } from '@mangotools/runtime';
import { expect, it } from 'vitest';
import { fieldValue, rowNotes } from './barReview.ts';
import { cutReview, saveCheck, setStock } from './cutReview.ts';
import { markCountForSheet } from './drawingLinkHelpers.ts';
import { acceptProposalsIntoModel } from './drawingPartTags.ts';
import { emptyMember } from './memberDraft.ts';
import { memberWarnings } from './memberValidation.ts';
import { createSampleProject } from './sampleData.ts';
import { fillSheet, sheetInfo, sourceNotes } from './sheetSources.ts';

const beam = {
  memberType: 'beam',
  memberId: 'b',
  barMark: 'B1-B1',
  singleBarCuttingLengthMm: '3425',
  shapeDetails: { shapeType: 'straight', dimensionsMm: { span: '3400' } },
} as SavedBar;
const signature = {
  name: 'Engineer',
  date: '2026-01-01',
  checked: true as const,
  startMm: 350,
  endMm: 350,
};
const project = setStock(createSampleProject(), 12000);
const rev = project.revisions[0];
const state = (i: SavedBar) => cutReview(i, project, rev).state;
it('never accepts a lap or short leg in place of beam support checks', () => {
  for (const lengthMm of ['5', '10'])
    expect(state({ ...beam, lap: { count: '1', lengthMm } as SavedBar['lap'] })).toBe('no');
  expect(
    state({ ...beam, shapeDetails: { shapeType: 'l-shape', dimensionsMm: { leg: '40' } } }),
  ).toBe('no');
});
it('requires lap or dowel evidence on columns and blocks unanswered questions and overstock', () => {
  const c = { ...beam, memberType: 'column' as const };
  expect(state(c)).toBe('no');
  expect(state({ ...c, lap: { count: '1', lengthMm: '800' } as SavedBar['lap'] })).toBe('check');
  const slab = { ...beam, memberType: 'slab' as const };
  expect(state(slab)).toBe('check');
  expect(cutReview(slab, project, { ...rev, memberQueries: { b: 'ask' } }).state).toBe('no');
  expect(state({ ...slab, singleBarCuttingLengthMm: '12000' })).toBe('check');
  expect(state({ ...slab, singleBarCuttingLengthMm: '15125' })).toBe('no');
  expect(() => saveCheck(project, rev, slab, signature)).toThrow();
});
it('keeps hook guidance separate from main bar notes and translates Hindi descriptions', () => {
  const tie = {
    ...beam,
    shapeDetails: { shapeType: 'closed-tie' as const, dimensionsMm: { A_inside: '80' } },
  };
  expect(rowNotes(tie)).toContain('Hook length not sized');
  expect(rowNotes(tie)).not.toContain('Lap');
  expect(state(tie)).toBe('check');
  expect(
    fieldValue({ ...beam, description: 'Bottom tension bars' }, 'description', 'hi'),
  ).toContain('निच');
});
function keys(type: Parameters<typeof emptyMember>[0], values: Record<string, string>) {
  return memberWarnings({ ...emptyMember(type), values }).map((w) => w.key);
}
it('flags soil footing cover, depth and mesh review', () => {
  expect(
    keys('footing', { clearCoverMm: '20', depthMm: '100', bottomMeshXSpacingMm: '600' }),
  ).toEqual(expect.arrayContaining(['clearCoverMm', 'depthMm', 'bottomMeshXSpacingMm']));
  expect(keys('footing', { clearCoverMm: '50', depthMm: '150' })).toEqual([]);
});
it('checks column steel area, bar count/size, cover exception and all pitch limits', () => {
  const column = {
    widthMm: '300',
    depthMm: '300',
    mainBarCount: '2',
    mainBarDiameterMm: '10',
    clearCoverMm: '20',
    tieSpacingMm: '230',
  };
  expect(keys('column', column)).toEqual(
    expect.arrayContaining([
      'clearCoverMm',
      'mainBarCount',
      'mainBarDiameterMm',

      'tieSpacingMm',
    ]),
  );
  expect(
    memberWarnings({ ...emptyMember('column'), values: column }).find(
      (w) => w.key === 'mainBarCount',
    )?.message,
  ).toContain('0.8%');
  const small = {
    ...column,
    widthMm: '200',
    clearCoverMm: '25',
    mainBarDiameterMm: '12',
    mainBarCount: '6',
  };
  expect(keys('column', small)).toEqual(['tieSpacingMm']);
  expect(keys('column', { ...small, tieSpacingMm: '192' })).toEqual([]);
  expect(keys('column', { ...small, mainBarDiameterMm: '16' })).toContain('clearCoverMm');
  expect(keys('column', { ...small, widthMm: '150', tieSpacingMm: '151' })).toContain(
    'tieSpacingMm',
  );
  expect(
    keys('column', {
      ...small,
      widthMm: '400',
      depthMm: '400',
      mainBarDiameterMm: '25',
      tieSpacingMm: '301',
    }),
  ).toContain('tieSpacingMm');
});
it('checks both estimated effective depth and 300 mm for vertical stirrups', () => {
  const beam = {
    clearCoverMm: '25',
    stirrupDiameterMm: '8',
    bottomBarDiameterMm: '14',
    depthMm: '400',
  };
  expect(keys('beam', { ...beam, stirrupSpacingMm: '270' })).toEqual([]);
  expect(keys('beam', { ...beam, stirrupSpacingMm: '271' })).toContain('stirrupSpacingMm');
  expect(keys('beam', { ...beam, depthMm: '700', stirrupSpacingMm: '301' })).toContain(
    'stirrupSpacingMm',
  );
});

it('counts accepted drawing marks once and keeps the page and printed revision', () => {
  const p = createSampleProject();
  const drawingId = 'd';
  const source = { drawingId, page: 2, x: 0, y: 0, width: 0.2, height: 0.1 };
  const info = sheetInfo([{ text: 'Rev R1' }, { text: 'S-01' }]);
  expect(sheetInfo([{ text: 'Rev R1' }, { text: 'Rev R2' }]).revision).toBeUndefined();
  p.drawings = [{ ...p.drawings[0], id: drawingId, sheetNumber: '', revision: '' }];
  p.drawings = fillSheet(p, drawingId, info.revision, info.sheetNumber);
  p.drawings = fillSheet(p, drawingId, 'R2');
  p.buildModel = acceptProposalsIntoModel(
    undefined,
    [{ id: 'one', mark: 'F1', kind: 'footing', source }],
    -1,
  );
  p.memberLinks = [];
  const r = p.revisions[0],
    m = r.members[0];
  m.label = 'F1';
  expect(sourceNotes(p, r, m.id, 'en')).toContain('S-01 / R1 · page 2');
  expect(markCountForSheet(p, drawingId)).toBe(1);
  r.scheduleSources = [
    {
      memberId: m.id,
      mark: 'F1',
      drawingId,
      page: 2,
      revision: 'R1',
      sheetNumber: 'S-01',
      count: 3,
    },
  ];
  expect(sourceNotes(p, r, m.id, 'hi')).toContain('फुटिंग तालिका × 3');
  expect(markCountForSheet(p, drawingId)).toBe(1);
});
