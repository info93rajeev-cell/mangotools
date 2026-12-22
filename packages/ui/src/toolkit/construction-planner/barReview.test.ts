import { expect, it } from 'vitest';
import { barError, duplicateMark, queriesFor, withChoices } from './barInputs.ts';
import { displayedShape, legs, memberNotes } from './barReview.ts';
import { draftFromMember, memberFromDraft } from './memberDraft.ts';
import { createSampleProject } from './sampleData.ts';
import { sampleSlab } from './sampleMembers.ts';

it('requires an explicit slab direction, including when editing a different member', () => {
  const slab = sampleSlab();
  const draft = draftFromMember(slab);
  draft.confirmed = true;
  expect(() => memberFromDraft(draft, 'slab')).toThrow(/Confirm bar direction/);
  expect(() => withChoices([slab], draft, 'en')).toThrow(/Confirm bar direction/);
  draft.values['legacy:' + slab.id] = 'length';
  expect(withChoices([slab], draft, 'en')[0].mainBarsRunAlong).toBe('length');
  expect(slab).not.toHaveProperty('mainBarsRunAlong');
});

it('keeps direction and paired laps through an edit', () => {
  const draft = draftFromMember(sampleSlab());
  draft.confirmed = true;
  Object.assign(draft.values, { mainBarsRunAlong: 'width', mainCount: '2' });
  expect(barError(draft)).toBe('lapError');
  draft.values.mainLength = '400';
  const saved = memberFromDraft(draft, 'slab');
  expect(saved.laps?.main.lengthMm.value).toBe(400);
  expect(draftFromMember(saved).values).toMatchObject({
    mainBarsRunAlong: 'width',
    mainCount: '2',
    mainLength: '400',
  });
});

it('flags another F1 but permits keeping the mark while editing', () => {
  const f = { ...createSampleProject().revisions[0].members[0], label: 'F1' };
  const draft = draftFromMember(f);
  expect(duplicateMark([f], draft)).toBe(false);
  expect(duplicateMark([f], { ...draft, id: '', label: ' f-1 ' })).toBe(true);
});

it('never turns a bend allowance into a measured leg', () => {
  const dimensionsMm = { length: '3000', bendAllowanceB: '75' };
  const shape = displayedShape({ shapeType: 'straight', dimensionsMm });
  expect(shape).toBe('l-shape');
  expect(legs(shape, dimensionsMm)).toEqual({ a: '3000', b: undefined });
  expect(legs('u-shape', { span: '3500', leg: '120' })).toEqual({ a: '120', b: '3500', c: '120' });
});

it('places the depth on the vertical tie leg for both methods', () => {
  expect(legs('closed-tie', { a_out: '250', b_out: '350', hook: '80' })).toEqual({
    a: '350',
    b: '250',
    c: '80',
  });
  expect(legs('closed-tie', { A_inside: '334', E_inside: '234' })).toEqual({
    a: '334',
    b: '234',
    c: undefined,
  });
});
it('checks the beam end length against the selected ends', () => {
  const draft = draftFromMember(createSampleProject().revisions[0].members[2]);
  draft.method = 'site-practice-method-b';
  draft.values.hangerEnds = 'u-both';
  expect(barError(draft)).toBe('legMismatch');
  draft.values.topBarEndHookLengthMm = '140';
  expect(barError(draft)).toBeUndefined();
  draft.values.hangerEnds = 'straight';
  expect(barError(draft)).toBe('legMismatch');
});
it('keeps the question on the correct member, alongside drawing information', () => {
  const project = createSampleProject();
  const rev = project.revisions[0];
  const slab = rev.members[3];
  const draft = { ...draftFromMember(slab), query: 'S-04 says 120 mm, schedule says 125 mm.' };
  rev.memberQueries = queriesFor(undefined, rev.members, rev.members, draft);
  const text = memberNotes(project, rev, slab.id);
  expect(text).toContain(draft.query);
  expect(text).toContain('S-02 / R2');
  expect(text).toContain('Main bars run along Width');
  expect(memberNotes(project, rev, rev.members[1].id)).toContain('135°');
  expect(queriesFor(rev.memberQueries, rev.members, [], draft, slab.id)).toEqual({});
});
