import * as runtime from '@mangotools/runtime';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../../generated/engine-loaders.ts';
import { describePartGuard, runPartGuards } from './modelGuards.ts';
import { createSampleBuildModel } from './sampleBuildModel.ts';

const { parts, rooms } = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
type Part = (typeof parts)[number];
function find(id: string): Part {
  const part = parts.find((row) => row.id === id);
  if (!part) throw new Error(`Expected ${id} in the sample`);
  return part;
}
const steps = (count: number) =>
  Array.from({ length: count }, (_, step) => ({ id: `x${step}`, step, date: '2026-12-20' }));
const propStage = (status: 'in-progress' | 'done') => [
  {
    id: 'prop-removal@1',
    templateId: 'prop-removal',
    floor: 1,
    status,
    progressPercent: 50,
    checksDone: [],
  },
];
async function check(part: Part, others: Part[], stages: runtime.SiteStage[] = []) {
  const all = [part, ...others.filter((row) => row.id !== part.id)];
  return describePartGuard(part, all, rooms, await runPartGuards(all, stages), 'en');
}

beforeEach(() => {
  const handle = runtime.createRequestHandler(engineLoaders, (signal) =>
    runtime.createBrowserContext({ signal }),
  );
  let id = 1;
  const host = {
    async run(operationId: string, input: unknown, params: unknown) {
      const response = await handle({ id: id++, type: 'run', operationId, input, params });
      return response as unknown;
    },
  };
  vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(host as runtime.WorkerHost);
});
afterEach(() => vi.restoreAllMocks());

it('stops masonry under a propped slab, and lets an engineer decide', async () => {
  const guard = await check(find('WALL-H00@1'), parts);
  expect(guard).toMatchObject({ blocked: true, hardLock: false });
  expect(guard.message).toContain('slab above');
});

it('opens prop removal only through the finished site stage', async () => {
  const slab = { ...find('S1@1'), log: steps(3) };
  expect(await check(slab, parts)).toMatchObject({ blocked: true, hardLock: true });
  expect((await check(slab, parts, propStage('in-progress'))).blocked).toBe(true);
  expect((await check(slab, parts, propStage('done'))).blocked).toBe(false);
});

it('asks instead of stopping when a house has no columns recorded', async () => {
  const slab = { ...find('S1@1'), log: [] };
  expect(await check(slab, [])).toMatchObject({ blocked: false, message: '' });
  expect((await check(slab, [])).note).toContain('No columns');
});

it('names what is pending, and never clears work when the check fails', async () => {
  const wall = { ...find('WALL-H00@1'), roomIds: ['r'], log: steps(1) };
  const pipe = { ...wall, id: 'p', kind: 'cold-water' as const, mark: 'CW9', log: steps(1) };
  const guard = await check(wall, [pipe]);
  expect(guard.message).toContain('CW9');
  expect(guard.note).toContain('No electrical work');
  expect(describePartGuard(wall, [], rooms, { status: 'failed' }, 'en')).toMatchObject({
    blocked: true,
    hardLock: true,
  });
});
