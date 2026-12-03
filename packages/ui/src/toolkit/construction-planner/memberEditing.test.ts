import { describe, expect, it } from 'vitest';
import { draftFromMember, emptyMember, memberFromDraft } from './memberDraft.ts';
import { editedMembers, nextMemberDraft } from './memberEditing.ts';
import { CONCRETE_GRADES, DIAMETERS } from './memberStrings.ts';

describe('member editing continuity', () => {
  it('retains the last member type and explicitly chosen method', () => {
    const next = nextMemberDraft('IS 1786 : 2008 (Fe 550D)', {
      ...emptyMember('column'),
      method: 'is2502-method-a',
      factor: '3',
    });
    expect(next.type).toBe('column');
    expect(next.method).toBe('is2502-method-a');
    expect(next.values.steelGrade).toBe('Fe550D');
    expect(next.confirmed).toBe(false);
  });
  it('does not offer invented grades or a 13 mm bar', () => {
    expect([...CONCRETE_GRADES]).not.toContain('banana');
    expect([...DIAMETERS]).not.toContain('13');
  });
  it('replaces an edited member in its original position', () => {
    const original = memberFromDraft(
      {
        ...emptyMember(),
        label: 'F1',
        confirmed: true,
        method: 'is2502-method-a',
        factor: '3',
        values: {
          count: '1',
          concreteGrade: 'M20',
          steelGrade: 'Fe500',
          clearCoverMm: '50',
          lengthMm: '2000',
          widthMm: '1500',
          depthMm: '400',
          bottomMeshXBarDiameterMm: '12',
          bottomMeshXSpacingMm: '150',
          bottomMeshYBarDiameterMm: '12',
          bottomMeshYSpacingMm: '150',
        },
      },
      'first',
    );
    const draft = draftFromMember(original);
    draft.confirmed = true;
    draft.values.count = '2';
    const result = editedMembers([original, { ...original, id: 'second' }], draft);
    expect(result.map((member) => member.id)).toEqual(['first', 'second']);
    expect(result[0].count.value).toBe(2);
    expect(original.count.value).toBe(1);
  });
});
