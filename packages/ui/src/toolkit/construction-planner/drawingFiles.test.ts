import { describe, expect, it } from 'vitest';
import { checkedDrawing } from './drawingFiles.ts';

describe('Drawing intake validation', () => {
  it('rejects missing, empty and disguised executable files', async () => {
    await expect(checkedDrawing(null)).rejects.toThrow();
    await expect(checkedDrawing(new File([], 'empty.pdf'))).rejects.toThrow();
    await expect(
      checkedDrawing(new File(['<script>bad</script>'], 'fake.pdf', { type: 'application/pdf' })),
    ).rejects.toThrow();
  });
  it('preserves selected file bytes and determines PDF type from content', async () => {
    const source = new File(['%PDF-1.7\nvalid-header'], 'plan.pdf');
    const checked = await checkedDrawing(source);
    expect(checked.type).toBe('application/pdf');
    expect(checked.name).toBe('plan.pdf');
    expect(await checked.arrayBuffer()).toEqual(await source.arrayBuffer());
  });
});
