import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import { engineLoaders } from '../../generated/engine-loaders.ts';
import * as runtime from '../../packages/runtime/src/index.ts';
import {
  reviewRow,
  scheduleRevision,
  scheduleRows,
} from '../../packages/ui/src/toolkit/construction-planner/drawingSchedule.ts';
import { currentRevision } from '../../packages/ui/src/toolkit/construction-planner/projectModel.ts';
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
function sheet(n: number) {
  const path = `engines/civil/src/operations/drawing-schedule/fixtures/00${n}-s0${n}.yaml`;
  return scheduleRows(parse(readFileSync(path, 'utf8')).input);
}
function empty() {
  const p = createSampleProject();
  p.revisions[0].members = [];
  return p;
}
const notes = {
  confirm: 'yes',
  k: '3',
  concreteGrade: 'M20',
  steelGrade: 'Fe500',
  angle: '135',
  ends: 'straight',
  footing: '50',
  column: '40',
  beam: '25',
  slab: '20',
  columnFloors: '2',
  beamFloors: '1',
  slabFloors: '1',
  axisS1: 'length',
  axisS2: 'length',
  axisS3: 'length',
  axisS4: 'length',
};
it('reads all three PDF schedules and calculates the answer key after explicit replacement', async () => {
  let p = empty();
  for (const i of [1, 2]) p = (await scheduleRevision(p, await sheet(i), notes))(p);
  const saved = currentRevision(p)?.members ?? [];
  const last = await sheet(3);
  await expect(scheduleRevision(p, last, notes)).rejects.toThrow();
  expect(
    reviewRow({ ...last[0], values: { ...last[0].values, widthMm: '100' } }, saved).different,
  ).toBe(true);
  const replace = Object.fromEntries(saved.map((m) => [`replace${m.label}`, m.id]));
  const apply = await scheduleRevision(p, last, {
    ...notes,
    ...replace,
    beamFloors: '2',
    slabFloors: '2',
  });
  p = apply(p);
  expect(() => apply(p)).toThrow();
  const result = currentRevision(p);
  const key = readFileSync('docs/construction-planner/test-house/answer-key.csv', 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1, -1);
  expect(result?.members.map((m) => [m.memberType, m.label, String(m.count.value)])).toEqual(
    key.map((line) => line.split(',').slice(0, 3)),
  );
  expect(result?.members.map((m) => m.id)).toEqual(saved.map((m) => m.id));
  expect(result?.members[0].count.origin).toBe('pdf-text-suggestion');
  expect(result?.members[0].clearCoverMm.origin).toBe('typed');
  expect(result?.members[3].count.origin).toBe('typed');
  expect(Number(result?.calculationOutput?.totalConcreteVolumeM3).toFixed(3)).toBe('36.134');
});
it('blocks missing direction, unconfirmed, duplicate and incomplete rows', async () => {
  const p = empty(),
    rows = await sheet(2);
  await expect(scheduleRevision(p, rows, { ...notes, axisS1: '' })).rejects.toThrow();
  await expect(scheduleRevision(p, rows, { ...notes, confirm: '' })).rejects.toThrow();
  await expect(scheduleRevision(p, [rows[0], rows[0]], notes)).rejects.toThrow();
  expect(reviewRow({ ...rows[0], conflict: true }, []).blocked).toBe(true);
  rows[0].cells[0].missing = 'blank';
  expect(reviewRow(rows[0], []).blocked).toBe(true);
});
