import { describe, expect, it, vi } from 'vitest';
import { withRetry } from './retry.ts';

describe('withRetry', () => {
  it('returns the first good result after faults', async () => {
    const run = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('fetch failed'))
      .mockResolvedValue('ok');
    await expect(withRetry('model', run, [0, 0])).resolves.toBe('ok');
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('throws the last fault when every try fails', async () => {
    const run = vi.fn<() => Promise<string>>().mockRejectedValue(new Error('fetch failed'));
    await expect(withRetry('model', run, [0, 0])).rejects.toThrow('fetch failed');
    expect(run).toHaveBeenCalledTimes(3);
  });
});
