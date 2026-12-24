import type { ConstructionProject } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import type { MemberInput } from './memberDraft.ts';
import { formatMemberTotals, formatRevisionDiffValue } from './RevisionReportSubpanels.tsx';
import { removeConfirmText } from './useMemberForm.ts';

describe('#543 engineer screen helpers', () => {
  it('formats remove confirmation in EN and HI with count and kg', () => {
    const member = {
      id: 'm1',
      label: 'S4',
      memberType: 'slab',
      count: { value: 2, unit: 'nos' },
    } as unknown as MemberInput;
    expect(removeConfirmText(member, '265.1', 'en')).toBe(
      'Remove S4 (2 nos, 265.1 kg) from the current list?',
    );
    expect(removeConfirmText(member, '265.1', 'hi')).toBe(
      'S4 (2 नग, 265.1 kg) को मौजूदा सूची से हटाएँ?',
    );
  });

  it('formats lap diff objects without [object Object]', () => {
    const val = { bottom: { count: 1, lengthMm: 600 } };
    expect(formatRevisionDiffValue(val, 'en')).toBe('Bottom: 1 x 600 mm');
    expect(formatRevisionDiffValue(val, 'hi')).toBe('नीचे: 1 x 600 mm');
    expect(formatRevisionDiffValue('plain', 'en')).toBe('plain');
  });

  it('formats member totals as marks and pieces', () => {
    const rev = {
      members: [{ count: { value: 4 } }, { count: { value: 10 } }],
    } as unknown as ConstructionProject['revisions'][number];
    expect(formatMemberTotals(rev, 'en')).toBe('2 marks, 14 pieces');
    expect(formatMemberTotals(rev, 'hi')).toBe('2 निशान, 14 नग');
  });
});
