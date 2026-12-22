import { createTestContext, executeOperation } from '@mangotools/core';
import { expect, it } from 'vitest';
import { drawingPartTags } from './operation.ts';

const tag = (text: string, x = 0.3, y = 0.5) => ({ text, x, y, width: 0.02, height: 0.016 });
const run = (items: ReturnType<typeof tag>[], gridLabels: string[] = []) =>
  executeOperation(
    drawingPartTags,
    { pageWidth: 1000, pageHeight: 800, items, gridLabels },
    {},
    createTestContext(),
  );

it('keeps each printed occurrence and never invents dimensions or normalises the mark', async () => {
  const labels = ['C-1', 'C1a', 'B 12', 'PB4', 'GB-5', 'W6', 'D7', 'ST1', 'V2', 'C1a', 'S-01'];
  const r = await run(labels.map((s) => tag(s)));
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.value.proposals.map((p) => p.mark)).toEqual(labels);
  expect(r.value.proposals.map((p) => p.kind)).toEqual([
    'column',
    'column',
    'beam',
    'beam',
    'beam',
    'window',
    'door',
    'stair',
    'ventilator',
    'column',
    'slab',
  ]);
  expect(r.value.proposals[0]?.box).toEqual({ x: 0.3, y: 0.5, width: 0.02, height: 0.016 });
});

it('explains exclusions and recognises a table in shuffled extraction order', async () => {
  const r = await run(
    [
      tag('S-01', 0.72, 0.9),
      tag('F2', 0.11, 0.14),
      tag('2', 0.16, 0.1),
      tag('F1', 0.11, 0.1),
      tag('4', 0.16, 0.14),
      tag('B3'),
      tag('10 dia'),
      tag('C1aa'),
      tag('C2', 0.11, 0.65),
    ],
    ['b3'],
  );
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.value.ignored.filter((i) => i.reason === 'schedule row').map((i) => i.index)).toEqual([
    1, 3,
  ]);
  expect(r.value.ignored.map((i) => i.reason)).toContain('sheet number');
  expect(r.value.ignored.map((i) => i.reason)).toContain('grid label');
  expect(r.value.proposals.map((p) => p.mark)).toEqual(['C2']);
});
it('does not remove repeated plan labels with adjacent dimensions', async () => {
  const r = await run([
    tag('B2', 0.1, 0.1),
    tag('3500', 0.17, 0.1),
    tag('B2', 0.1, 0.14),
    tag('4000', 0.17, 0.14),
  ]);
  expect(r.ok && r.value.proposals).toHaveLength(2);
});
it('warns only on empty pages, including whitespace', async () => {
  for (const items of [[], [tag('  ')], [tag('NOTES')]]) {
    const r = await run(items);
    expect(r.ok && r.value.proposals).toEqual([]);
    expect(r.ok && r.warnings.some((w) => w.code === 'CIVIL_NO_TEXT')).toBe(
      items[0]?.text !== 'NOTES',
    );
  }
});
it('rejects a label extending outside the page', async () => {
  expect((await run([tag('F2', 0.99)])).ok).toBe(false);
});
