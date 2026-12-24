import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import { engineLoaders } from '../../generated/engine-loaders.ts';
import * as runtime from '../../packages/runtime/src/index.ts';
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
} from '../../packages/ui/src/toolkit/construction-planner/drawingRooms.ts';
import { runPartGuards } from '../../packages/ui/src/toolkit/construction-planner/model/modelGuards.ts';
import { linkRooms } from '../../packages/ui/src/toolkit/construction-planner/roomLinks.ts';

const { items, pageWidth, pageHeight } = parse(
  readFileSync('engines/civil/src/operations/drawing-rooms/fixtures/001-a01.yaml', 'utf8'),
).input;
const page = { items, pageWidth, pageHeight };
const fields = { height: '3000', base: '0', thickness: '230' };
function empty() {
  const p = createSampleProject();
  p.buildModel = { rooms: [], parts: [] };
  return p;
}
const all = new Set(['3500,0', '0,0', '3500,4000', '0,4000']);

import { recordPartStep } from '../../packages/ui/src/toolkit/construction-planner/model/modelActions.ts';
import {
  addTypedRoom,
  canRemoveRoom,
  housePlaces,
  OUTSIDE_ID,
  ROOF_ID,
  removeTypedRoom,
} from '../../packages/ui/src/toolkit/construction-planner/model/roomPlaces.ts';
import {
  applyRoomChanges,
  roomChanges,
  roomChoices,
  types,
} from '../../packages/ui/src/toolkit/construction-planner/model/roomWork.ts';

import {
  factKeys,
  nextKey,
  roomWarnings,
} from '../../packages/ui/src/toolkit/construction-planner/model/roomWorkRules.ts';

async function house() {
  const p = empty();
  for (const level of [0, 1]) {
    const plan = await readRooms(page, { ...fields, base: level ? '3000' : '0' });
    p.buildModel = confirmedModel(p, plan, level, all);
  }
  if (!p.buildModel) throw Error();
  return p.buildModel;
}
const step = (m: runtime.BuildModel, id: string) =>
  recordPartStep(m, id, { date: '2026-12-22', note: 'test' });
it('keeps the A-01 rooms and walls on both floors and draws only explicit schematic choices', async () => {
  const m = await house();
  expect(m.rooms).toHaveLength(8);
  expect(m.parts).toHaveLength(24);
  const ids = m.rooms.map((r) => r.id);
  const empty = await roomChanges(m, ids, {});
  expect(empty.model).toEqual(m);
  const choice = Object.fromEntries(types.map((k) => [k, {}]));
  const { model } = await roomChanges(m, ids, choice);
  const made = model.parts.filter((p) => p.schematic);
  expect(made).toHaveLength(8 * types.length);
  expect(new Set(made.map((p) => p.id)).size).toBe(8 * types.length);
  for (const p of made) {
    expect(p.roomIds).toHaveLength(1);
    expect(p.facts).toBeUndefined();
    expect(p.boxes[0].z).toBeGreaterThanOrEqual(p.level * 3000);
  }
  expect(linkRooms(model.parts, model.rooms)).toEqual(model.parts);
  expect((await roomChanges(model, ids, choice)).model).toEqual(model);
});
it('retains facts, plans and history and refuses stale or unconfirmed removals', async () => {
  const m = await house(),
    id = m.rooms[0].id;
  const c = { 'light-circuit': { circuit: 'L3', breaker: 'label', wire: 'as printed' } };
  const first = await roomChanges(m, [id], c);
  const part = first.model.parts.at(-1);
  if (!part) throw Error();
  part.plannedFor = '2026-12-23';
  const updated = await roomChanges(first.model, [id], c);
  expect(updated.model.parts.at(-1)?.plannedFor).toBe(part.plannedFor);
  const logged = step(updated.model, part.id);
  const changed = await roomChanges(logged, [id], { 'light-circuit': { circuit: 'L4' } });
  expect(roomChoices(changed.model, id)).toEqual({ 'light-circuit': { circuit: 'L4' } });
  expect(changed.model.parts.at(-1)?.log).toEqual(logged.parts.at(-1)?.log);
  const remove = await roomChanges(changed.model, [id], {});
  expect(() => applyRoomChanges(changed.model, remove, false)).toThrow();
  expect(() => applyRoomChanges(logged, remove, true)).toThrow();
  expect(applyRoomChanges(changed.model, remove, true)).toEqual(m);
});
it('isolates toilet and living plaster and tiles by room and floor with the unchanged guard', async () => {
  const m = await house();
  const rooms = m.rooms.filter((r) => /TOILET|LIVING/.test(r.name));
  const ids = rooms.map((r) => r.id);
  let { model } = await roomChanges(m, ids, {
    floor: {},
    'light-circuit': {},
    'cold-water': { pipe: 'typed', slope: 'typed' },
  });
  const walls = model.parts.filter(
    (p) => p.kind === 'wall' && p.roomIds.length === 1 && ids.includes(p.roomIds[0]),
  );
  const guards = await runPartGuards(model.parts, []);
  if (guards.status !== 'ready') throw Error();
  expect(guards.byId.get(walls[0].id)?.openGuards).toEqual([]);
  const checks: runtime.BuildPart[] = [];
  for (const r of rooms) {
    const parts = model.parts.filter((p) => p.roomIds.length === 1 && p.roomIds[0] === r.id);
    const find = (kind: string) => parts.find((p) => p.kind === kind) as runtime.BuildPart;
    const wall = find('wall'),
      floor = find('floor');
    checks.push(wall, floor);
    model = step(step(model, wall.id), floor.id);
    if ((r.name === 'LIVING') === (r.level === 0)) {
      model = step(model, find('light-circuit').id);
      const pipe = find('cold-water').id;
      model = step(step(model, pipe), pipe);
    }
  }
  const result = await runPartGuards(model.parts, []);
  if (result.status !== 'ready') throw Error();
  for (const p of checks) {
    const room = rooms.find((r) => r.id === p.roomIds[0]);
    const ready = (room?.name === 'LIVING') === (p.level === 0);
    const expected = p.kind === 'wall' ? ['conduit-and-boxes', 'pressure-test'] : ['pressure-test'];
    expect(result.byId.get(p.id)?.openGuards.map((g) => g.code)).toEqual(ready ? [] : expected);
  }
});

it('saves room work in the sample house, whose rooms also carry a Hindi name', async () => {
  const m = createSampleProject().buildModel;
  if (!m) throw Error();
  expect(m.rooms[0]?.nameHi).toBeTruthy();
  const { model } = await roomChanges(m, [m.rooms[0].id], { earthing: {} });
  expect(model.parts).toHaveLength(m.parts.length + 1);
  expect(model.rooms).toEqual(m.rooms);
});
it('keeps several named circuits of one kind and takes away only the chosen one', async () => {
  const m = await house();
  const id = m.rooms[0].id;
  const choices = {
    'power-circuit': {},
    'power-circuit:2': { name: 'Geyser', wire: '4 mm²' },
    'power-circuit:3': { name: 'Pump' },
  };
  expect(nextKey(choices, 'power-circuit')).toBe('power-circuit:4');
  const { model } = await roomChanges(m, [id], choices);
  const made = model.parts.filter((p) => p.schematic);
  expect(made.map((p) => p.facts?.name)).toEqual([undefined, 'Geyser', 'Pump']);
  expect(new Set(made.map((p) => JSON.stringify(p.boxes))).size).toBe(3);
  expect(roomChoices(model, id)).toEqual(choices);
  const { 'power-circuit:2': _, ...left } = choices;
  const next = await roomChanges(model, [id], left);
  expect(next.removed.map((p) => p.facts?.name)).toEqual(['Geyser']);
});
it('keeps facts an older version saved for a tank or a board', async () => {
  const m = await house();
  const old = { tank: { pipe: '1000 L', slope: 'abc' }, 'distribution-board': { wire: '6 mm²' } };
  const { model } = await roomChanges(m, [m.rooms[0].id], old);
  expect(roomChoices(model, m.rooms[0].id)).toEqual(old);
  expect(factKeys('tank', old.tank)).toEqual(['litres', 'pipe', 'slope']);
});
it('works without a drawing: typed rooms, the roof and the yard', async () => {
  let m = addTypedRoom(undefined, ' Bathroom 1 ', 1);
  expect(() => addTypedRoom(m, 'bathroom 1', 1)).toThrow('ROOM_SAME');
  expect(() => addTypedRoom(m, '  ', 1)).toThrow('ROOM_NAME');
  const room = m.rooms[0];
  expect(canRemoveRoom(m, room)).toBe(true);
  expect(removeTypedRoom(m, room.id).rooms).toEqual([]);
  m = (await roomChanges(m, [room.id], { soil: { pipe: '110 mm' } })).model;
  expect(m.parts[0]).toMatchObject({ boxes: [], level: 1, roomIds: [room.id] });
  expect(canRemoveRoom(m, room)).toBe(false);
  const places = housePlaces(m, 2);
  const roof = await roomChanges(m, [ROOF_ID], { tank: { litres: '1000' } }, places);
  const yard = await roomChanges(
    roof.model,
    [OUTSIDE_ID],
    { 'sewer-line': { pipe: '110 mm', slope: '1:57' }, 'septic-tank': {} },
    housePlaces(roof.model, 2),
  );
  expect(yard.model.rooms.map((r) => r.id)).toEqual([room.id, ROOF_ID, OUTSIDE_ID]);
  expect(yard.model.parts.map((p) => p.level)).toEqual([1, 2, 0, 0]);
  // The whole project still opens from storage and from a backup.
  const project = { ...empty(), buildModel: yard.model };
  const read = runtime.constructionProjectSchema.parse(JSON.parse(JSON.stringify(project)));
  expect(read.buildModel).toEqual(JSON.parse(JSON.stringify(yard.model)));
});
it('warns about fire risk, wet rooms and flat drains, and stays quiet for good choices', () => {
  const hall = { id: 'h', name: 'Hall', level: 0 };
  const bath = { id: 'b', name: 'COM. TOILET', level: 0 };
  const warn = (...a: Parameters<typeof roomWarnings>) => roomWarnings(...a);
  expect(warn('light-circuit', { wire: '1.5 mm²', breaker: '32 A' }, hall, true)).toEqual([
    'breakerBig',
  ]);
  expect(warn('light-circuit', { wire: '1.5 mm²', breaker: '10 A' }, hall, true)).toEqual([]);
  expect(warn('power-circuit', { wire: '0.75 mm²', breaker: '63 A' }, bath, true)).toEqual([
    'breakerBig',
    'wireThin',
    'wetSocket',
  ]);
  expect(warn('ac-circuit', { wire: '4 mm²', breaker: '25 A' }, hall, true)).toEqual([]);
  expect(warn('soil', { pipe: '50 mm', slope: '1:57' }, bath, false)).toEqual([
    'soilThin',
    'noVent',
  ]);
  expect(warn('soil', { pipe: '110 mm', slope: '1:80' }, bath, true)).toEqual(['slopeFlat']);
  expect(warn('sewer-line', { pipe: '160 mm', slope: '1:100' }, hall, true)).toEqual([]);
  expect(warn('waste', { pipe: '110 mm', slope: '1 in 57' }, hall, true)).toEqual([]);
});
