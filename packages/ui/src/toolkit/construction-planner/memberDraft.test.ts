import { describe, expect, it } from 'vitest';
import { emptyMember, memberFromDraft } from './memberDraft.ts';

describe('Confirmed member input adapter', () => {
  it('rejects unconfirmed inputs and never invents method factors', () => {
    const draft = emptyMember();
    expect(() => memberFromDraft(draft, 'new')).toThrow();
    draft.confirmed = true;
    draft.label = 'F1';
    draft.method = 'is2502-method-a';
    expect(() => memberFromDraft(draft, 'new')).toThrow('factor');
  });
  it('preserves explicit mm inputs without calculating or mixing method-B fields into method A', () => {
    const draft = {
      ...emptyMember(),
      label: 'F1',
      confirmed: true,
      method: 'is2502-method-a',
      factor: '3',
      values: {
        count: '1',
        concreteGrade: 'M25',
        steelGrade: 'Fe 500',
        clearCoverMm: '50',
        lengthMm: '2000',
        widthMm: '1500',
        depthMm: '400',
        bottomMeshXBarDiameterMm: '12',
        bottomMeshXSpacingMm: '150',
        bottomMeshYBarDiameterMm: '12',
        bottomMeshYSpacingMm: '150',
        bendLegHeightMm: '900',
      },
    };
    const member = memberFromDraft(draft, 'F1');
    expect(member.memberType).toBe('footing');
    if (member.memberType !== 'footing') return;
    expect(member.lengthMm.value).toBe(2000);
    expect(member.bendLegHeightMm).toBeUndefined();
    expect(member.lengthMm.confirmedByUser).toBe(true);
  });
});
