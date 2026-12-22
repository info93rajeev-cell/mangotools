import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../generated/engine-loaders.ts';
import * as runtime from '../../packages/runtime/src/index.ts';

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

import { checkedDrawing } from '../../packages/ui/src/toolkit/construction-planner/drawingFiles.ts';
import { shortRoomName } from '../../packages/ui/src/toolkit/construction-planner/model/modelActions.ts';

it('retains slash-separated architectural labels in both languages', () => {
  const rooms = [{ name: 'PORCH / PARKING', id: 'porch', level: 0 }];
  expect(shortRoomName(rooms, 'porch', 'hi')).toBe('PORCH / PARKING');
  expect(shortRoomName(rooms, 'porch', 'en')).toBe('PORCH / PARKING');
  expect(shortRoomName([{ name: 'Kitchen / रसोई', id: 'r0', level: 0 }], 'r0', 'hi')).toBe('रसोई');
});
it('accepts ASCII DXF by content and rejects binary files and disguised HTML', async () => {
  const file = (text: string) => checkedDrawing(new File([text], 'house.dxf'));
  await expect(file('0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF')).resolves.toMatchObject({
    type: 'application/dxf',
  });
  for (const bad of ['AC1032', 'AutoCAD Binary DXF\0', '<svg>'])
    await expect(file(bad)).rejects.toThrow();
});

import type { BuildModel } from '../../packages/runtime/src/index.ts';
import {
  accept,
  initial,
  load,
  review,
} from '../../packages/ui/src/toolkit/construction-planner/dxf/data.ts';

const source = 'docs/construction-planner/dxf-sample/';
const geometry = (m: BuildModel) =>
  m.parts.flatMap((p) => p.boxes.map((b) => [b.x, b.y, b.z, b.dx, b.dy, b.dz].join())).sort();
it('matches the #514 test geometry, reports D4 and protects saved floor work', async () => {
  const text = readFileSync(`${source}plan-1365.dxf`, 'utf8');
  const expected = JSON.parse(readFileSync(`${source}expected-model.json`, 'utf8'));
  const { drawing, suggested } = await load(text);
  expect(drawing.dimension).toMatchObject({
    drawingLength: '35',
    writtenMm: '10668',
    agrees: true,
  });
  const fields = {
    ...initial(drawing),
    left: '0',
    bottom: '0',
    right: '35',
    top: '39',
    confirm: 'yes',
    wallMm: '3048',
    doorMm: '2134',
    sillMm: '914',
    headMm: '2134',
    W9: '1524',
    overhangMm: '457',
    thicknessMm: '152',
  };
  const result = await review(text, suggested, fields);
  expect(result.rooms).toHaveLength(8);
  expect(result.unread.some((u) => u.reason === 'check-room-links:D4')).toBe(true);
  expect(result.rooms.find((r) => r.name === 'COM. TOILET')?.outside).toBe(false);
  expect(result.rooms.find((r) => r.name === 'LIVING ROOM')?.differs).toBe(true);
  expect(result.parts.some((p) => p.kind === 'door' && p.exterior)).toBe(false);
  expect(result.stairs[0]).toMatchObject({ treadMm: '142', riserMm: '213' });
  const saved = accept(undefined, result, 'sheet1');
  expect(geometry(saved)).toEqual(geometry(expected));
  saved.parts[0].plannedFor = '2026-12-31';
  expect(accept(saved, result, 'sheet1')).toEqual(saved);
  expect(() => accept(saved, result, 'other')).toThrow('FLOOR');
  const next = await review(text, suggested, { ...fields, level: '1', baseMm: '3200' });
  expect(accept(saved, next, 'sheet2').rooms).toHaveLength(16);
  expect(() => accept(saved, next, 'sheet1')).toThrow('FLOOR');
  const changed = await review(text, suggested, { ...fields, wallMm: '3100' });
  expect(() => accept(saved, changed, 'sheet1')).toThrow('CHANGED');
});
