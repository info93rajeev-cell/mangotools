import * as runtime from '@mangotools/runtime';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../generated/engine-loaders.ts';
import {
  acceptProposalsIntoModel,
  findProposedParts,
  type PdfTextItemBox,
} from './drawingPartTags.ts';
import { applyPositions, checkPositions, modelInput, readLayout } from './drawingPlacement.ts';
import { createSampleProject } from './sampleData.ts';
import { sampleColumn, sampleFooting } from './sampleMembers.ts';
import { floorFields, placeFloors, savedHeights, storeHeights } from './sheetHeights.ts';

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

const size = { width: 1190, height: 842 };
const item = (text: string, x: number, y: number): PdfTextItemBox => ({
  text,
  x,
  y,
  width: 0.012,
  height: 0.014,
});

describe('finding parts on a drawing', () => {
  beforeEach(() => vi.spyOn(runtime, 'getWorkerHost').mockImplementation(realWorkerHost));
  afterEach(() => vi.restoreAllMocks());

  it('checks a missing distance, requires depth and updates only reviewed boxes', async () => {
    const items = [
      item('1', 0.2, 0.1),
      item('2', 0.6, 0.1),
      item('A', 0.1, 0.6),
      item('B', 0.1, 0.2),
      item('4000', 0.06, 0.4),
      item('F1', 0.2, 0.6),
      item('F2', 0.6, 0.6),
    ];
    const page = { items, pageWidth: 1000, pageHeight: 1000 };
    const incomplete = await readLayout(page);
    expect(incomplete.ready).toBe(false);
    const grid = await readLayout(page, incomplete, { 'x-1-2': '4000' });
    expect(grid.ready).toBe(true);
    const found = await findProposedParts(items, 's-01', 1, size);
    const project = createSampleProject();
    project.revisions[0].members = [{ ...sampleFooting(), label: 'F1' }];
    const model = acceptProposalsIntoModel(undefined, found.proposals, 0);
    project.buildModel = model;
    const input = modelInput(project, model.parts, -1, grid, {});
    const missing = await checkPositions(input);
    expect(missing.unplaced.map((m) => m.reason)).toEqual(['depth', 'member']);
    const r = await checkPositions({ ...input, foundationDepthMm: '1500' });
    expect(r.placed[0].box).toEqual({ x: -1000, y: -750, z: -1500, dx: 2000, dy: 1500, dz: 400 });
    expect(model.parts[0].boxes).toEqual([]);
    const saved = applyPositions(project, project, r);
    expect(saved.buildModel.parts[0].boxes).toEqual([r.placed[0].box]);
    expect(saved.buildModel.parts[1]).toBe(model.parts[1]);
    expect(() => applyPositions(saved, project, r)).toThrow();
  });
  it('accepts and places shared floors once with one foundation and independent overrides', async () => {
    const items = [
      item('1', 0.2, 0.1),
      item('2', 0.6, 0.1),
      item('A', 0.1, 0.6),
      item('B', 0.1, 0.2),
      item('4000', 0.06, 0.4),
      item('C1', 0.2, 0.6),
      item('F1', 0.6, 0.6),
    ];
    const page = { items, pageWidth: 1000, pageHeight: 1000 };
    const grid = await readLayout(page, await readLayout(page), { 'x-1-2': '4000' });
    const { proposals } = await findProposedParts(items, 's-01', 1, size);
    const project = createSampleProject();
    project.revisions[0].members = [
      { ...sampleColumn(), label: 'C1' },
      { ...sampleFooting(), label: 'F1' },
    ];
    const model = acceptProposalsIntoModel(undefined, proposals, [0, 1, 0]);
    project.buildModel = acceptProposalsIntoModel(model, proposals, [0, 1]);
    expect(project.buildModel.parts).toHaveLength(3);
    const fields = {
      plinthMm: '450',
      depthMm: '1050',
      typicalMm: '3000',
      '0storeyHeightMm': '3100',
      '1beamTopMm': '6050',
    };
    expect(savedHeights(storeHeights(fields))).toEqual(fields);
    expect(floorFields(fields, 1)).toEqual({
      foundationDepthMm: '1500',
      floorTopMm: '3100',
      beamTopMm: '6050',
      storeyHeightMm: '3000',
    });
    const result = await placeFloors(project, model.parts, grid, fields);
    expect(result.unplaced).toEqual([]);
    expect(result.placed.map((x) => x.box.z).sort((a, b) => a - b)).toEqual([-1500, 0, 3100]);
    const saved = { ...project, sheetHeights: storeHeights(fields) };
    expect(() => applyPositions(saved, project, result)).toThrow();
  });
  it('refuses an oversized multi-floor batch without adding a partial floor', async () => {
    const prop = (await findProposedParts([item('C1', 0.2, 0.6)], 's-01', 1, size)).proposals[0];
    const batch = Array.from({ length: 2501 }, (_, i) => ({ ...prop, id: String(i) }));
    const initial = acceptProposalsIntoModel(undefined, [prop, prop], 0);
    expect(initial.parts).toHaveLength(1);
    expect(() => acceptProposalsIntoModel(initial, batch, [1, 2])).toThrow(RangeError);
    expect(initial.parts).toHaveLength(1);
  });
  it('says when the page has no text, as in scans', async () => {
    expect(await findProposedParts([], 's-01', 1, size)).toEqual({
      status: 'no-text',
      proposals: [],
    });
  });

  it('keeps every printed mark, also when four beams share one name', async () => {
    const items = [
      item('B1', 0.2, 0.2),
      item('B1', 0.2, 0.5),
      item('S1', 0.2, 0.35),
      item('GRID', 0.1, 0.1),
    ];
    const found = await findProposedParts(items, 's-02', 1, size);
    expect(found.proposals.map((part) => part.mark)).toEqual(['B1', 'B1', 'S1']);
    const ground = acceptProposalsIntoModel(undefined, found.proposals, 0);
    expect(ground.parts).toHaveLength(3);
    expect(acceptProposalsIntoModel(ground, found.proposals, 0).parts).toHaveLength(3);
    const both = acceptProposalsIntoModel(ground, found.proposals, 1);
    expect(both.parts.map((part) => part.level)).toEqual([0, 0, 0, 1, 1, 1]);
  });

  it('puts footings in the foundation whatever floor is chosen', async () => {
    const found = await findProposedParts([item('F1', 0.3, 0.3)], 's-01', 1, size);
    expect(acceptProposalsIntoModel(undefined, found.proposals, 2).parts[0]?.level).toBe(-1);
  });

  it('does not offer the sheet number printed in the title as a slab', async () => {
    const items = [item('S-01', 0.1, 0.05), item('S1', 0.4, 0.4), item('F1', 0.3, 0.3)];
    const own = await findProposedParts(items, 'd', 1, size, 'S-01');
    expect(own.proposals.map((part) => part.mark)).toEqual(['S1', 'F1']);
    const plain = await findProposedParts(items, 'd', 1, size, 'S1');
    expect(plain.proposals.map((part) => part.mark)).toContain('S1');
  });
});
