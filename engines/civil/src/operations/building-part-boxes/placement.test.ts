import { createTestContext, executeOperation } from '@mangotools/core';
import { expect, it } from 'vitest';
import { buildingPartBoxes } from './operation.ts';
import type { Input, Part } from './schema.ts';

const grid = {
  confirmed: true,
  lines: [
    { axis: 'x', label: '1', pagePosition: 0.8, positionMm: '0' },
    { axis: 'x', label: '2', pagePosition: 0.2, positionMm: '3500' },
    { axis: 'y', label: 'A', pagePosition: 0.1, positionMm: '0' },
    { axis: 'y', label: 'B', pagePosition: 0.9, positionMm: '4500' },
  ],
} as const;
const part = (id: string, kind: string, mark: string, x: number, y: number): Part => ({
  id,
  mark,
  kind,
  level: 0,
  confirmed: true,
  box: { x: x - 0.01, y: y - 0.01, width: 0.02, height: 0.02 },
});
const c = part('c', 'column', 'C-1', 0.8, 0.1);
const b = part('b', 'beam', 'B4', 0.8, 0.5);
const foot = part('f', 'footing', 'F1', 0.8, 0.1);
const data: Input = {
  grid: { confirmed: true, lines: [...grid.lines] },
  parts: [b, c, part('d', 'column', 'C2', 0.8, 0.9), foot],
  levels: [{ level: 0, floorTopMm: '0', storeyHeightMm: '3000', beamTopMm: '3000' }],
  members: [
    { kind: 'column', mark: 'C1', widthMm: '230', depthMm: '300' },
    { kind: 'column', mark: 'C2', widthMm: '230', depthMm: '380' },
    { kind: 'beam', mark: 'B4', widthMm: '230', depthMm: '450', lengthMm: '4270' },
    { kind: 'footing', mark: 'F1', widthMm: '1200', lengthMm: '1200', depthMm: '350' },
  ],
};
async function run(patch: Partial<Input> = {}) {
  const r = await executeOperation(
    buildingPartBoxes,
    { ...data, ...patch },
    {},
    createTestContext(),
  );
  if (!r.ok) throw Error(r.error.code);
  return r.value;
}
it('places a reversed plan, keeps the clash and asks for foundation depth', async () => {
  const r = await run();
  expect(r.unplaced).toEqual([{ id: 'f', reason: 'depth' }]);
  expect(r.clashes).toEqual([{ id: 'b', writtenMm: '4270', clearMm: '4160' }]);
  expect(r.placed.find((p) => p.id === 'b')?.box).toEqual({
    x: -115,
    y: 150,
    z: 2550,
    dx: 230,
    dy: 4160,
    dz: 450,
  });
});
it('uses saved support boxes only on the same level', async () => {
  const supports = (await run()).placed
    .filter((p) => p.id !== 'b')
    .map((p) => ({ level: 0, box: p.box }));
  expect((await run({ parts: [b], supports })).placed).toHaveLength(1);
  expect(
    (await run({ parts: [b], supports: supports.map((s) => ({ ...s, level: 1 })) })).unplaced[0]
      .reason,
  ).toBe('columns');
});
it('returns one explanation per failed placement without dropping repeated marks', async () => {
  const parts = [
    { ...c, confirmed: false },
    { ...b, box: undefined },
    part('e', 'column', 'C1', 0.5, 0.5),
    part('f', 'column', 'C6', 0.8, 0.1),
    part('g', 'wall', 'W1', 0.8, 0.1),
  ];
  expect((await run({ parts })).unplaced.map((p) => p.reason).sort()).toEqual([
    'crossing',
    'member',
    'not-confirmed',
    'page-box',
    'unsupported',
  ]);
  expect((await run({ levels: [], parts: [c] })).unplaced[0].reason).toBe('level');
  expect(
    (await run({ members: [...data.members, data.members[0]], parts: [c] })).unplaced[0].reason,
  ).toBe('duplicate-mark');
  expect((await run({ grid: { ...data.grid, confirmed: false } })).placed).toEqual([]);
  expect((await run({ grid: { ...data.grid, lines: [] } })).placed).toEqual([]);
});
