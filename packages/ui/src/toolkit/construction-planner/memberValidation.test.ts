import { describe, expect, it } from 'vitest';
import { emptyMember } from './memberDraft.ts';
import { defaultSteelGrade, memberWarnings, validateMemberDraft } from './memberValidation.ts';

describe('member form validation and review warnings', () => {
  it('reports missing inputs by field without throwing', () => {
    const errors = validateMemberDraft(emptyMember());
    expect(errors.some((error) => error.key === 'label')).toBe(true);
    expect(errors.some((error) => error.key === 'lengthMm')).toBe(true);
  });
  it('flags oversized spacing without inventing a replacement', () => {
    const draft = {
      ...emptyMember(),
      values: {
        lengthMm: '1000',
        widthMm: '1000',
        clearCoverMm: '50',
        bottomMeshXSpacingMm: '5000',
        count: '501',
      },
    };
    const warnings = memberWarnings(draft);
    expect(warnings.some((warning) => warning.key === 'bottomMeshXSpacingMm')).toBe(true);
    expect(warnings.some((warning) => warning.key === 'count')).toBe(true);
    expect(draft.values.bottomMeshXSpacingMm).toBe('5000');
  });
  it.each(['10', '80'])('warns about cover %s', (clearCoverMm) => {
    expect(memberWarnings({ ...emptyMember(), values: { clearCoverMm } })[0].key).toBe(
      'clearCoverMm',
    );
  });
  it('takes the initial grade from project standard', () => {
    expect(defaultSteelGrade('IS 1786 : 2008 (Fe 550D)')).toBe('Fe550D');
    expect(defaultSteelGrade('')).toBe('');
  });
});

it('warns when slab main bars would run along the longer side', () => {
  const slab = (lengthMm: string, widthMm: string) =>
    memberWarnings({
      ...emptyMember('slab'),
      values: { lengthMm, widthMm },
    }).map((warning) => warning.key);
  expect(slab('3500', '4000')).toContain('widthMm');
  expect(slab('4000', '3500')).not.toContain('widthMm');
  expect(slab('', '3500')).not.toContain('widthMm');
});
