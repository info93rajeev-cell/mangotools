import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import { engineLoaders } from '../../generated/engine-loaders.ts';
import * as runtime from '../../packages/runtime/src/index.ts';
import { roomHeights } from '../../packages/ui/src/toolkit/construction-planner/drawingRooms.ts';
import { createSampleProject } from '../../packages/ui/src/toolkit/construction-planner/sampleData.ts';

function realWorkerHost(): runtime.WorkerHost {
  const handle = runtime.createRequestHandler(engineLoaders, (signal) =>
    runtime.createBrowserContext({ signal }),
  );
  let nextId = 1;
  return {
    async run(operationId, input, params) {
      const response = await handle({ id: nextId++, type: 'run', operationId, input, params });
      if (!response?.ok) {
        return {
          ok: false,
          error: response?.error ?? {
            code: 'INTERNAL_ERROR',
            messageKey: 'errors.INTERNAL_ERROR',
          },
        };
      }
      return { ok: true, value: response.value, warnings: response.warnings };
    },
    dispose() {},
  };
}

beforeEach(() => vi.spyOn(runtime, 'getWorkerHost').mockImplementation(realWorkerHost));
afterEach(() => vi.restoreAllMocks());

import {
  confirmedModel,
  readRooms,
  roomId,
  saveRooms,
} from '../../packages/ui/src/toolkit/construction-planner/drawingRooms.ts';
import { filterVisibleParts } from '../../packages/ui/src/toolkit/construction-planner/model/modelActions.ts';
import { runPartGuards } from '../../packages/ui/src/toolkit/construction-planner/model/modelGuards.ts';
import {
  floorDetails,
  linkRooms,
} from '../../packages/ui/src/toolkit/construction-planner/roomLinks.ts';

const { items, pageWidth, pageHeight } = parse(
  readFileSync('engines/civil/src/operations/drawing-rooms/fixtures/001-a01.yaml', 'utf8'),
).input;
const page = { items, pageWidth, pageHeight };
const fields = { height: '3000', base: '0', thickness: '230' };
const choices = {
  'D1-1': 'x:3500:0:4000',
  'D1-1offset': '500',
  'D1-1sill': '0',
  'W1-1': 'y:0:7500:4000',
  'W1-1offset': '700',
  'W1-1sill': '900',
};
function empty() {
  const p = createSampleProject();
  p.buildModel = { rooms: [], parts: [] };
  return p;
}
const all = new Set(['3500,0', '0,0', '3500,4000', '0,4000']);
it('uses the actual A-01 grid, requires thickness and per-room consent, and never guesses opening positions', async () => {
  const p = empty();
  const missing = await readRooms(page, {});
  expect(missing.writtenThickness).toBeUndefined();
  expect(missing.rooms.every((r) => r.issue === 'details')).toBe(true);
  const wrong = await readRooms(page, { ...fields, thickness: '250' });
  expect(() => confirmedModel(p, wrong, 0, all)).toThrow();
  const plan = await readRooms(page, fields);
  expect(plan.openings).toHaveLength(9);
  expect(plan.walls).toHaveLength(12);
  expect(plan.walls.filter((w) => w.rooms.length === 2)).toHaveLength(4);
  expect(() => confirmedModel(p, plan, 0, new Set())).toThrow();
  const single = confirmedModel(p, plan, 0, new Set(['3500,0']));
  expect(single.rooms.map((r) => r.name)).toEqual(['LIVING']);
  expect(single.parts).toHaveLength(4);
  const saved = saveRooms(p, p, single);
  expect(() => saveRooms(saved, p, single)).toThrow();
  const model = confirmedModel(saved, plan, 0, all);
  expect(model.parts).toHaveLength(12);
  expect(confirmedModel({ ...saved, buildModel: model }, plan, 0, all)).toEqual(model);
});
it('cuts entered doors and windows and rejects overlap, unknown walls or out-of-bounds heights', async () => {
  const p = empty(),
    initial = await readRooms(page, fields);
  const placed = await readRooms(page, { ...fields, ...choices }, initial);
  const model = confirmedModel(p, placed, 0, all);
  expect(model.parts.find((x) => x.kind === 'door')?.boxes[0]).toEqual({
    x: 4000,
    y: -115,
    z: 0,
    dx: 1000,
    dy: 230,
    dz: 2100,
  });
  expect(model.parts.find((x) => x.kind === 'window')?.boxes[0]).toEqual({
    x: 7385,
    y: 700,
    z: 900,
    dx: 230,
    dy: 1200,
    dz: 1200,
  });
  expect(
    model.parts.find((x) => x.kind === 'wall' && x.id.includes(choices['D1-1']))?.boxes,
  ).toHaveLength(3);
  expect(
    model.parts.find((x) => x.kind === 'wall' && x.id.includes(choices['W1-1']))?.boxes,
  ).toHaveLength(4);
  for (const f of [{ 'D1-1': 'unknown' }, { 'W1-1sill': '2100' }, { 'W1-1': choices['D1-1'] }]) {
    const bad = await readRooms(page, { ...fields, ...choices, ...f }, initial);
    expect(bad.issues).toContain('position');
    expect(() => confirmedModel(p, bad, 0, all)).toThrow();
  }
});
function slab(x: number, dx: number, done = false): runtime.BuildPart {
  return {
    id: `slab${x}`,
    mark: 'S',
    kind: 'slab',
    level: 0,
    boxes: [{ x, y: 0, z: 2875, dx, dy: 4000, dz: 125 }],
    confirmed: true,
    roomIds: [],
    log: done
      ? Array.from({ length: 4 }, (_, step) => ({ id: `step${step}`, step, date: '2026-12-22' }))
      : [],
  };
}
it('filters a single room and checks its own slab plus shared walls with the #501 guard', async () => {
  const p = empty();
  const plan = await readRooms(page, fields);
  const living = roomId(0, plan.rooms[0]);
  p.buildModel = {
    rooms: [],
    parts: [
      slab(3500, 4000, true),
      slab(0, 3500),
      { ...slab(0, 3500), id: 'pipe', boxes: [], kind: 'cold-water' },
    ],
  };
  const model = confirmedModel(p, plan, 0, all, { pipe: '3500,0' });
  const visible = filterVisibleParts(model.parts, '0', living);
  expect(visible.filter((p) => p.kind === 'wall')).toHaveLength(4);
  expect(visible.filter((p) => p.kind === 'slab').map((p) => p.id)).toEqual(['slab3500']);
  expect(visible.some((p) => p.id === 'pipe')).toBe(true);
  const guards = await runPartGuards(model.parts, []);
  if (guards.status !== 'ready') throw Error('guard');
  const exterior = visible.find((p) => p.kind === 'wall' && p.id.includes('x:3500:0:4000'));
  const shared = visible.find((p) => p.kind === 'wall' && p.id.includes('y:0:3500:4000'));
  expect(guards.byId.get(exterior?.id ?? '')?.openGuards).toEqual([]);
  expect(guards.heldUpBy).toContainEqual({
    id: shared?.id,
    code: 'slab-deshuttered',
    partIds: ['slab0'],
  });
  const col = { ...slab(3500, 4000), kind: 'column' as const };
  expect(floorDetails({ rooms: [], parts: [col] }, 0)).toEqual({ base: '2875', height: '125' });
  expect(linkRooms([col], model.rooms)[0].roomIds).toEqual([living]);
  expect(linkRooms([{ ...col, level: 1 }], model.rooms)[0].roomIds).toEqual([]);
});

it('preserves shared heights and takes floor overrides into account in the architectural review', async () => {
  const project = empty();
  const sheetHeights = {
    plinthMm: 450,
    depthMm: 1050,
    typicalMm: 3000,
    floors: { 0: { storeyHeightMm: 3100 } },
  };
  const p = { ...project, sheetHeights };
  const heights = roomHeights(p, 1);
  expect(heights).toEqual({ base: '3100', height: '3000' });
  const plan = await readRooms(page, { ...heights, thickness: '230' });
  const model = confirmedModel(p, plan, 1, all);
  expect(model.rooms[0].box?.z).toEqual(3100);
  expect(saveRooms(p, p, model).sheetHeights).toEqual(sheetHeights);
  expect(() => saveRooms(project, p, model)).toThrow();
});
