import { describe, expect, it } from 'vitest';
import { isUsableMask, toOpacity } from './backgroundModelEngine.ts';

describe('the answer of the background model', () => {
  it('turns logits into opacity, so that half seen hair stays half seen', () => {
    const [sure, half, faint, gone] = toOpacity([16, 0, -1.4, -16]);
    expect(sure).toBeCloseTo(1, 4);
    expect(half).toBeCloseTo(0.5, 5);
    // Taken as opacity, -1.4 would have been cut away.
    expect(faint).toBeCloseTo(0.198, 2);
    expect(gone).toBeCloseTo(0, 4);
  });

  it('leaves opacity as it is', () => {
    expect(Array.from(toOpacity([0, 0.25, 1]))).toEqual([0, 0.25, 1]);
  });

  it('refuses an empty, flat or broken mask', () => {
    expect(isUsableMask(new Float32Array([0, 0.9]), 2)).toBe(true);
    expect(isUsableMask(new Float32Array([0.5, 0.5]), 2)).toBe(false);
    expect(isUsableMask(new Float32Array([0, Number.NaN]), 2)).toBe(false);
    expect(isUsableMask(new Float32Array([0, 1]), 4)).toBe(false);
  });
});
