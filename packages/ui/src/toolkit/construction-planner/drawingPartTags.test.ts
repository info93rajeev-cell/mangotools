import * as runtime from '@mangotools/runtime';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../generated/engine-loaders.ts';
import {
  acceptProposalsIntoModel,
  findProposedParts,
  type PdfTextItemBox,
} from './drawingPartTags.ts';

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
