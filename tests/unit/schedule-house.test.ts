import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import { engineLoaders } from '../../generated/engine-loaders.ts';
import * as runtime from '../../packages/runtime/src/index.ts';
import { bbsCsv } from '../../packages/ui/src/toolkit/construction-planner/bbsReport.ts';
import {
  cutReview,
  saveCheck,
  setStock,
} from '../../packages/ui/src/toolkit/construction-planner/cutReview.ts';
import { markCountForSheet } from '../../packages/ui/src/toolkit/construction-planner/drawingLinkHelpers.ts';
import {
  floorChoice,
  reviewRow,
  scheduleRevision,
  scheduleRows,
} from '../../packages/ui/src/toolkit/construction-planner/drawingSchedule.ts';
import { drawingLinksForMember } from '../../packages/ui/src/toolkit/construction-planner/memberPreviewHelper.ts';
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

it('adds the roof once, preserving both sources, totals and the short axis', async () => {
  let p = empty();
  for (const i of [1, 2])
    p = (await scheduleRevision(p, await sheet(i), notes, { drawingId: `d${i}`, page: 1 }))(p);
  expect(Number(currentRevision(p)?.calculationOutput?.totalConcreteVolumeM3).toFixed(3)).toBe(
    '23.823',
  );
  const rows = await sheet(3);
  const fields = { ...notes, ...Object.fromEntries(rows.map((r) => [`action${r.mark}`, 'add'])) };
  const source = { drawingId: 'd3', page: 1 };
  expect(rows.find((r) => r.mark === 'S1')?.mainShort).toBe(true);
  await expect(scheduleRevision(p, rows, { ...fields, axisS1: 'width' }, source)).rejects.toThrow();
  p = (await scheduleRevision(p, rows, fields, source))(p);
  const revision = currentRevision(p);
  expect(revision?.members.find((m) => m.label === 'B1')?.count.value).toBe(6);
  expect(
    revision?.scheduleSources?.filter((s) => s.mark === 'B1').map((s) => [s.sheetNumber, s.count]),
  ).toEqual([
    ['S-02', 3],
    ['S-03', 3],
  ]);
  expect(revision?.scheduleSources?.[0].revision).toBe('R1');
  expect(Number(revision?.calculationOutput?.totalConcreteVolumeM3).toFixed(3)).toBe('36.134');
  expect(Number(revision?.calculationOutput?.totalRebarWeightKg).toFixed(1)).toBe('2615.8');
  expect(revision?.calculationOutput?.bbsItems.find((i) => i.barMark === 'S1-M1')).toMatchObject({
    singleBarCuttingLengthMm: '3625',
    totalBarCount: '56',
  });
  await expect(scheduleRevision(p, rows, fields, source)).rejects.toThrow();
});

it('uses separate parts for differences and permits a checked direction exception', async () => {
  const s2 = await sheet(2),
    s3 = await sheet(3);
  let p = empty();
  p = (await scheduleRevision(p, s2, notes, { drawingId: 'd2', page: 1 }))(p);
  const old = currentRevision(p)?.members.find((m) => m.label === 'S1');
  const row = s3.find((r) => r.mark === 'S1');
  if (!row || !old) throw Error();
  expect(floorChoice(row, old, notes, []).action).toBe('add');
  expect(
    floorChoice({ ...row, values: { ...row.values, widthMm: '4200' } }, old, notes, []).action,
  ).toBe('separate');
  expect(floorChoice(row, old, { ...notes, slab: '30' }, []).action).toBe('separate');
  const f = { ...notes, actionS1: 'separate', axisS1: 'width' };
  await expect(scheduleRevision(p, [row], f)).rejects.toThrow();
  p = (await scheduleRevision(p, [row], { ...f, overrideS1: 'yes' }, { drawingId: 'd3', page: 1 }))(
    p,
  );
  expect(currentRevision(p)?.members.find((m) => m.label === 'S1 (S-03)')?.mainBarsRunAlong).toBe(
    'width',
  );
  expect(currentRevision(p)?.members.find((m) => m.id === old.id)).toEqual(old);
});
it('round trips row evidence and sources, denies missing evidence and invalidates on edit', async () => {
  let p = empty();
  p = (await scheduleRevision(p, await sheet(2), notes, { drawingId: 'd2', page: 1 }))(p);
  const r = currentRevision(p);
  const bar = r?.calculationOutput?.bbsItems.find((b) => b.barMark === 'B1-B1');
  if (!r || !bar) throw Error();
  expect(cutReview(bar, p, r).state).toBe('no');
  const sign = {
    checked: true as const,
    name: 'Site engineer',
    date: '2025-01-02',
    startMm: 220,
    endMm: 230,
  };
  expect(() => saveCheck(p, r, bar, sign)).toThrow();
  p = setStock(p, 12000);
  for (const patch of [
    { name: ' ' },
    { date: '2025-02-30' },
    { startMm: 0 },
    { endMm: undefined },
  ]) {
    expect(() => saveCheck(p, r, bar, { ...sign, ...patch })).toThrow();
  }
  p = saveCheck(p, r, bar, sign);
  expect(cutReview(bar, p, r).state).toBe('confirmed');
  expect(cutReview(bar, p, { ...r, memberQueries: { [bar.memberId]: 'check' } }).state).toBe('no');
  expect(cutReview(bar, setStock(p, 10000), r).state).toBe('no');
  expect(cutReview(bar, saveCheck(p, r, bar), r).state).toBe('no');
  const csv = bbsCsv(p, r.revisionNumber);
  expect(csv).toContain('"Confirmed"');
  expect(csv).toContain('Site engineer');
  expect(csv).toContain('S-02, Rev R0, page 1');
  expect(csv).not.toContain('"yes"');
  expect(markCountForSheet(p, 'd2')).toBe(r.members.length);
  expect(drawingLinksForMember(p, bar.memberId)[0]?.drawingId).toBe('d2');
  const restored = runtime.importProject(runtime.exportProject(p));
  if (restored.status !== 'success') throw Error();
  expect(restored.project.barChecks).toEqual(p.barChecks);
  expect(currentRevision(restored.project)?.scheduleSources).toEqual(r.scheduleSources);
  const next = await sheet(3);
  const fields = {
    ...notes,
    ...Object.fromEntries(next.map((row) => [`action${row.mark}`, 'add'])),
  };
  p = (await scheduleRevision(p, next, fields, { drawingId: 'd3', page: 1 }))(p);
  expect(cutReview(bar, p, currentRevision(p)).state).toBe('no');
  expect(() => saveCheck(p, r, bar, sign)).toThrow();
});
