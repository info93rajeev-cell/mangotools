import { createTestContext, executeOperation } from '@mangotools/core';
import { expect, it } from 'vitest';
import { drawingGridLayout } from './operation.ts';
import type { GridInput } from './schema.ts';

function t(text: string, x: number, y: number) {
  return { text, x: x - 0.005, y: y - 0.005, width: 0.01, height: 0.01 };
}
const plan = [
  t('1', 0.2, 0.1),
  t('2', 0.5, 0.1),
  t('3', 0.9, 0.1),
  t('A', 0.1, 0.8),
  t('B', 0.1, 0.4),
  t('3000', 0.35, 0.9),
  t('4000', 0.7, 0.9),
  t('4000', 0.05, 0.6),
];
async function read(items = plan, corrections?: GridInput['corrections']) {
  const r = await executeOperation(
    drawingGridLayout,
    { items, pageWidth: 1000, pageHeight: 1000, corrections },
    {},
    createTestContext(),
  );
  if (!r.ok) throw Error(r.error.code);
  return r.value;
}
it('reads reversed axes with a common page scale and matching overall', async () => {
  const r = await read(
    [...plan, t('7000', 0.55, 0.97)].map((m) => ({
      ...m,
      x: 1 - m.x - m.width,
      y: 1 - m.y - m.height,
    })),
  );
  expect(r.issues).toEqual([]);
  expect(r.lines.map((l) => l.positionMm)).toEqual(['0', '3000', '7000', '0', '4000']);
  expect(r.lines[0].pagePosition).toBeCloseTo(0.8);
});
it('requires written spacing and accepts an explicit correction', async () => {
  const items = plan.filter((i) => i.text !== '3000');
  const r = await read(items);
  expect(r.ready).toBe(false);
  expect(r.lines[2].positionMm).toBeNull();
  expect(
    (await read(items, { spacing: [{ axis: 'x', from: '1', to: '2', distanceMm: '3000' }] })).ready,
  ).toBe(true);
  expect((await read([])).issues).toHaveLength(2);
});
it('reports inconsistent scales and totals without changing the text or position', async () => {
  const r = await read([...plan, t('7100', 0.55, 0.97)], {
    spacing: [{ axis: 'y', from: 'A', to: 'B', distanceMm: '5000' }],
  });
  expect(r.issues.map((i) => i.reason)).toEqual(['overall', 'scale']);
  expect(r.lines.at(-1)?.positionMm).toBe('5000');
  expect(r.lines.at(-1)?.pagePosition).toBeCloseTo(0.4);
});
it('rejects conflicting dimensions, skipped labels and duplicate corrections', async () => {
  expect((await read([...plan, t('4500', 0.7, 0.94)])).ready).toBe(false);
  expect((await read(plan.filter((i) => i.text !== '2'))).ready).toBe(false);
  const a = { axis: 'x' as const, label: '2', pagePosition: 0.5 };
  expect((await read(plan, { lines: [a, a] })).ready).toBe(false);
});
