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
  applyRoomChanges,
  roomChanges,
  roomChoices,
  types,
} from '../../packages/ui/src/toolkit/construction-planner/model/roomWork.ts';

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
  expect(made).toHaveLength(8 * 13);
  expect(new Set(made.map((p) => p.id)).size).toBe(104);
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
