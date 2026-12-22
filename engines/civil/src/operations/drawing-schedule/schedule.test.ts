import { expect, it } from 'vitest';
import { readTables } from './tables.ts';

const row = (txt: string[], y: number) =>
  txt.map((text, i) => ({ text, x: 0.2 + 0.08 * i, y, width: 0.04, height: 0.015 }));
const head = row(['Mark', 'Nos', 'b x D', 'Height', 'Main bars', 'Ties'], 0.1);
const first = row(['C1', '4', '230 x 300', '3000', '6 - 12 dia', '8 @ 150'], 0.13);
it('never borrows a missing or unreadable value from a neighbour', () => {
  const r = readTables([
    ...head,
    ...first.filter((i) => i.text !== '3000'),
    ...row(['C2', '?', '230 x ?', '3000', '6 - 16 dia', '8 @ 150'], 0.16),
  ]);
  expect(r[0].cells[3]).toMatchObject({ missing: 'blank', box: null });
  expect(r[0].values).not.toHaveProperty('heightMm');
  expect(r[1].cells[1].missing).toBe('unreadable');
  expect(r[1].values).not.toHaveProperty('widthMm');
  expect(r[1].values.tieSpacingMm).toBe('150');
});
it('flags both sides of a size conflict and retains source boxes', () => {
  const r = readTables([
    ...first,
    ...head,
    ...row(['C-1', '4', '230 x 380', '3000', '6-16', '8 @ 150'], 0.16),
  ]);
  expect(r.map((x) => x.conflict)).toEqual([true, true]);
  expect(r[0].cells[2].box?.x).toBe(first[2].x);
  expect(readTables(first)).toEqual([]);
});
it('does not choose between two overlapping cells', () => {
  const result = readTables([...head, ...first, first[2]]);
  expect(result[0].cells[2].missing).toBe('ambiguous');
  expect(result[0].values).not.toHaveProperty('depthMm');
});
