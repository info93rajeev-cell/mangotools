import { describe, expect, it, vi } from 'vitest';
import { draftKey, editDraft } from './entryDrafts.ts';
import { hasFormDraft, useFormDraft } from './useFormDraft.ts';

vi.mock('preact/hooks', () => ({
  useState(initial: () => object) {
    const value = initial();
    return [value, (update: unknown) => typeof update === 'function' && update(value)];
  },
}));

describe('unfinished forms (#538)', () => {
  it('restores only the same project, form and record and clears on discard', () => {
    const key = draftKey('a', 'expense', 'r');
    const empty = { amount: '' };
    useFormDraft(key, empty).change({ amount: '1.' });
    expect(useFormDraft(key, empty)).toMatchObject({ values: { amount: '1.' }, restored: true });
    expect(hasFormDraft(draftKey('b', 'expense', 'r'))).toBe(false);
    expect(hasFormDraft(draftKey('a', 'expense'))).toBe(false);
    expect(hasFormDraft(draftKey('a', 'worker', 'r'))).toBe(false);
    expect(editDraft('a', 'expense', [{ id: 's' }, { id: 'r' }])).toEqual({
      mode: 'edit',
      id: 'r',
    });
    useFormDraft(key, empty).clear();
    expect(editDraft('a', 'expense', [{ id: 'r' }])).toBeNull();
  });
  it('forgets a field changed back to its starting value', () => {
    const key = draftKey('p', 'wage');
    useFormDraft(key, { amount: '10' }).change({ amount: '11' });
    useFormDraft(key, { amount: '10' }).change({ amount: '10' });
    expect(hasFormDraft(key)).toBe(false);
  });
});
