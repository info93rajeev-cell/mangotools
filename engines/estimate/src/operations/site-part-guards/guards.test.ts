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
  for (const other of [make('slab', 3), make('slab', 4, ['a'])]) {
    expect(await checks(wall, other)).toEqual(['slab-deshuttered']);
  }
  expect(await checks(wall, slab, make('slab', 2, ['a'], 0, 'other'))).toEqual([
    'slab-deshuttered',
  ]);
});
it('asks about the slab when none is recorded on the level', async () => {
  const r = await run(make('wall', 0), make('slab', 1, ['a'], 1));
  expect(r.ok && r.value.parts[0]).toMatchObject({
    openGuards: [],
    notes: [{ code: 'not-recorded', check: 'slab-deshuttered' }],
  });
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
  expect(await checks(make('floor', 0), pipe)).toEqual(['pressure-test']);
  expect(await checks(make('tank', 0), pipe)).toEqual([]);
});
it('keeps unlocated work open and lists absent services separately', async () => {
  const wall = make('wall', 1);
  const r = await run(wall, make('light-circuit', 1), make('soil', 0, ['kitchen']));
  expect(r.ok && r.value.parts[0]).toMatchObject({
    openGuards: [],
    notes: [{ code: 'not-recorded', check: 'pressure-test', roomIds: ['a'] }],
  });
  expect(await checks(wall)).toEqual([]);
  expect(await checks(make('wall', 1, []))).toEqual([]);
  expect(await checks(make('floor', 1))).toEqual([]);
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

it('separates missing and pending services across shared rooms', async () => {
  const r = await run(
    make('wall', 1, ['a', 'b']),
    make('hot-water', 1),
    make('light-circuit', 1, ['a', 'b']),
  );
  expect(r.ok && r.value.parts[0]).toMatchObject({
    openGuards: [{ code: 'pressure-test' }],
    notes: [{ code: 'not-recorded', check: 'pressure-test', roomIds: ['b'] }],
  });
});
it('checks columns supporting the beam or slab before work through casting', async () => {
  for (const kind of ['beam', 'slab'] as const) {
    const part = make(kind, 0, [], 1);
    const cast = make('column', 2, [], 1);
    expect(await checks(part, cast, make('column', 1, [], 0, 'ground'))).toEqual([]);
    expect(await checks(part, cast, make('column', 1, [], 1, 'second'))).toEqual(['columns-cast']);
    const casting = { ...part, stepsDone: kind === 'beam' ? 1 : 2 };
    expect(await checks(casting, make('column', 1, [], 1))).toEqual(['columns-cast']);
    // No column recorded on this level: a brick house, or a sheet not read yet.
    const none = await run(casting, make('column', 1, [], 0));
    expect(none.ok && none.value.parts[0]).toMatchObject({
      openGuards: [],
      notes: [{ code: 'not-recorded', check: 'columns-cast' }],
    });
  }
});
it('clears prop removal only with the correct finished stage level', async () => {
  const parts = [make('slab', 3, [], 0), make('slab', 3, [], 1, 'upper')];
  const r = await executeOperation(
    sitePartGuards,
    { parts, finishedPropRemovalLevels: [0] },
    {},
    createTestContext(),
  );
  expect(r.ok && r.value.parts.map((x) => x.openGuards)).toEqual([
    [],
    [{ code: 'prop-removal', canOverride: false }],
  ]);
});

it('names the parts that hold the work up', async () => {
  const r = await run(
    make('wall', 1, ['a']),
    make('hot-water', 1, ['a'], 0, 'HW1'),
    make('soil', 0, [], 0, 'unplaced'),
    make('vent', 0, ['b'], 0, 'elsewhere'),
  );
  expect(r.ok && r.value.heldUpBy).toEqual([
    { id: 'wall', code: 'pressure-test', partIds: ['HW1', 'unplaced'] },
  ]);
});

it('builds walls before the slab in a house without columns', async () => {
  const extra = async (parts: Part[], input: object) => {
    const r = await executeOperation(sitePartGuards, { parts, ...input }, {}, createTestContext());
    return r.ok && r.value.parts[0]?.openGuards;
  };
  const walls = { wallsCarrySlab: true };
  expect(await extra([make('wall', 0), make('slab', 0)], walls)).toEqual([]);
  expect(await extra([make('slab', 2), make('wall', 0)], walls)).toEqual([
    { code: 'walls-built', canOverride: true },
  ]);
  expect(await extra([make('slab', 2), make('wall', 1)], walls)).toEqual([]);
});
it('holds a pour for its steel check and curing for a full week', async () => {
  const extra = async (part: Part, input: object) => {
    const r = await executeOperation(
      sitePartGuards,
      { parts: [part], ...input },
      {},
      createTestContext(),
    );
    return r.ok && r.value.parts[0]?.openGuards;
  };
  const open = { uninspectedPours: [{ kind: 'column', level: 0 }] };
  expect(await extra(make('column', 1), open)).toEqual([
    { code: 'steel-inspection', canOverride: true },
  ]);
  expect(await extra(make('column', 1, ['a'], 1), open)).toEqual([]);
  const cast = { ...make('column', 2), lastStepOn: '2026-12-01' };
  expect(await extra(cast, { today: '2026-12-07' })).toEqual([
    { code: 'curing-days', canOverride: false },
  ]);
  expect(await extra(cast, { today: '2026-12-08' })).toEqual([]);
});

it('holds a circuit test for the board and earth, taps for tiles and tiles for the water test', async () => {
  const first = async (parts: Part[], input: object) => {
    const r = await executeOperation(sitePartGuards, { parts, ...input }, {}, createTestContext());
    if (!r.ok) throw Error(r.error.code);
    return r.value;
  };
  const on = { tradeChecks: true };
  const codes = async (parts: Part[], input: object) =>
    (await first(parts, input)).parts[0]?.openGuards;
  const circuit = make('light-circuit', 2);
  const board = make('distribution-board', 1, ['b']);
  const earth = make('earthing', 1, ['yard']);
  const held = await first([circuit, board, earth], on);
  expect(held.parts[0]?.openGuards).toEqual([{ code: 'board-and-earth', canOverride: true }]);
  expect(held.heldUpBy[0]?.partIds).toEqual(['distribution-board', 'earthing']);
  expect(await codes([circuit, board, earth], {})).toEqual([]);
  const wired = make('distribution-board', 2, ['b']);
  expect(await codes([circuit, wired, make('earthing', 2, ['yard'])], on)).toEqual([]);
  // The upper floor uses the board below when it has none of its own.
  expect(
    await codes([make('ac-circuit', 2, ['a'], 1), wired, make('earthing', 2, ['yard'])], on),
  ).toEqual([]);
  expect((await first([circuit], on)).parts[0]).toMatchObject({
    openGuards: [],
    notes: [{ check: 'board-and-earth' }],
  });

  const tap = make('cold-water', 2);
  expect(await codes([tap, make('floor', 1)], on)).toEqual([
    { code: 'tiles-done', canOverride: true },
  ]);
  expect(await codes([tap, make('floor', 2)], on)).toEqual([]);
  expect(await codes([tap], on)).toEqual([]);

  const tile = make('floor', 1);
  const wet = { openWetLevels: [0] };
  expect(await codes([tile, tap], wet)).toEqual([{ code: 'ponding-test', canOverride: true }]);
  expect(await codes([tile, make('light-circuit', 1)], wet)).toEqual([]);
  expect(await codes([tile, tap], { openWetLevels: [1] })).toEqual([]);
});

it('never holds a wall for a sewer line outside', async () => {
  const wall = make('wall', 1, []);
  expect(await checks(wall, make('sewer-line', 0, ['outside']))).toEqual([]);
});
