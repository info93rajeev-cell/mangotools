import { createTestContext, executeOperation } from '@mangotools/core';
import { expect, it } from 'vitest';
import { sitePartGuards } from './operation.ts';
import { BUILD_PART_STEPS, type Part } from './schema.ts';

const make = (
  kind: Part['kind'],
  stepsDone: number,
  roomIds = ['a'],
  level = 0,
  id: string = kind,
) => ({ id, kind, stepsDone, roomIds, level });
const run = (...parts: Part[]) =>
  executeOperation(sitePartGuards, { parts }, {}, createTestContext());
async function checks(...parts: Part[]) {
  const result = await run(...parts);
  expect(result.ok).toBe(true);
  return result.ok && result.value.parts[0]?.openGuards.map((g) => g.code);
}
it('requires every overhead slab in every room on the same storey', async () => {
  const wall = make('wall', 0, ['a', 'b']);
  const slab = make('slab', 4, ['a', 'b']);
  expect(await checks(wall, slab)).toEqual([]);
  for (const other of [make('slab', 3), make('slab', 4, ['a']), make('slab', 4, ['a', 'b'], 1)]) {
    expect(await checks(wall, other)).toEqual(['slab-deshuttered']);
  }
  expect(await checks(wall, slab, make('slab', 2, ['a'], 0, 'other'))).toEqual([
    'slab-deshuttered',
  ]);
});
it('checks all local circuits and pipes before plaster but only pipes before tile', async () => {
  const wall = make('wall', 1);
  const tile = make('floor', 1);
  const light = make('light-circuit', 1);
  const water = make('hot-water', 2);
  const ac = make('ac-circuit', 0);
  const pipe = make('soil', 1);
  expect(await checks(wall, ac, light, water, pipe)).toEqual([
    'conduit-and-boxes',
    'pressure-test',
  ]);
  expect(
    await checks(wall, water, light, make('vent', 0, ['b']), make('power-circuit', 0, ['a'], 1)),
  ).toEqual([]);
  expect(await checks(tile, ac, water)).toEqual([]);
  expect(await checks(tile, water, pipe)).toEqual(['pressure-test']);
  expect(await checks(make('floor', 0), pipe)).toEqual([]);
});
it('keeps missing or unlocated work open for review', async () => {
  expect(await checks(make('wall', 1))).toEqual(['conduit-and-boxes', 'pressure-test']);
  expect(await checks(make('floor', 1, []), make('waste', 2))).toEqual(['pressure-test']);
  expect(await checks(make('floor', 1), make('waste', 2), make('vent', 1, []))).toEqual([
    'pressure-test',
  ]);
});
it('does not grant prop removal or accept an override', async () => {
  const slab = make('slab', 3);
  const r = await run(slab);
  expect(r.ok && r.value.parts[0]?.openGuards).toEqual([
    { code: 'prop-removal', canOverride: false },
  ]);
  expect((await run({ ...slab, ...{ allowedBy: { name: 'Test', reason: 'Test' } } })).ok).toBe(
    false,
  );
});
it('returns the next step or null for every LM-1 kind, including a large project', async () => {
  const parts = Array.from({ length: 1500 }, (_, i) => make('door', 0, ['a'], 0, String(i)));
  const result = await run(...parts);
  expect(result.ok && result.value.parts).toHaveLength(1500);
  for (const [kind, steps] of Object.entries(BUILD_PART_STEPS)) {
    for (let i = 0; i <= steps.length; i++) {
      const r = await run(make(kind as Part['kind'], i));
      expect(r.ok && r.value.parts[0]?.nextStep).toBe(steps[i] ?? null);
    }
  }
  expect(await checks(make('wall', 3))).toEqual([]);
  expect((await run()).ok).toBe(true);
});
it('rejects bad counts and duplicate ids', async () => {
  const wall = make('wall', 0);
  expect(await run(wall, wall)).toMatchObject({
    ok: false,
    error: { code: 'ESTIMATE_DUPLICATE_ID', path: 'parts.1.id' },
  });
  expect(await run(make('floor', 3))).toMatchObject({
    ok: false,
    error: { code: 'ESTIMATE_PART_STEP_RANGE' },
  });
  expect((await run(make('wall', 0.5))).ok).toBe(false);
});
