import { describe, expect, it, vi } from 'vitest';
import { draftKey, editDraft, materialKey, materialStart } from './entryDrafts.ts';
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
  it('keeps the usage shortcut separate from an unfinished purchase', () => {
    const empty = { quantity: '' };
    const purchase = materialKey('p', 'received');
    const use = materialKey('p', 'used');
    useFormDraft(purchase, empty).change({ quantity: '4' });
    expect(materialStart('p')).toBe('received');
    expect(useFormDraft(use, empty).restored).toBe(false);
    useFormDraft(use, empty).change({ quantity: '2' });
    expect(materialStart('p')).toBe('used');
    expect(useFormDraft(purchase, empty).values.quantity).toBe('4');
    useFormDraft(use, empty).clear();
    expect(materialStart('p')).toBe('received');
    useFormDraft(purchase, empty).clear();
    expect(materialStart('p')).toBeNull();
  });
  it('forgets a field changed back to its starting value', () => {
    const key = draftKey('p', 'wage');
    useFormDraft(key, { amount: '10' }).change({ amount: '11' });
    useFormDraft(key, { amount: '10' }).change({ amount: '10' });
    expect(hasFormDraft(key)).toBe(false);
  });
});
