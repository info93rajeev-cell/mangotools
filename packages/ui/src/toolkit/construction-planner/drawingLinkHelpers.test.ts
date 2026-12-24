import * as runtime from '@mangotools/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../generated/engine-loaders.ts';
import {
  addMarkToProjectLinks,
  appendDoneToProjectLinks,
  buildVisibleMarks,
  defaultStageForMember,
  distinctFloorKeys,
  memberProgressInfo,
  normalizeBox,
  removeDoneFromProjectLinks,
} from './drawingLinkHelpers.ts';
import { runMemberProgress } from './memberProgressAdapter.ts';
import { PlannerSession } from './plannerSession.ts';
import { projectActions } from './projectActions.ts';
import { createSampleProject } from './sampleData.ts';

function realWorkerHost(): runtime.WorkerHost {
  const handle = runtime.createRequestHandler(engineLoaders, (signal) =>
    runtime.createBrowserContext({ signal }),
  );
  let nextId = 1;
  return {
    async run(operationId, input, params) {
      const response = await handle({ id: nextId++, operationId, input, params });
      return response.ok
        ? { ok: true, value: response.value, warnings: response.warnings }
        : { ok: false, error: response.error };
    },
    destroy() {},
  };
}

describe('EV-2 Drawing Link Helpers & Real Member Progress', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes reversed or out-of-bounds drag boxes with minimum fractional size', () => {
    const reversed = normalizeBox({ x: 0.82, y: 0.74 }, { x: 0.18, y: 0.22 });
    expect(reversed).toEqual({ x: 0.18, y: 0.22, width: 0.64, height: 0.52 });

    const tiny = normalizeBox({ x: 0.99, y: -0.2 }, { x: 1.4, y: 0.001 });
    expect(tiny.x).toBe(0.98);
    expect(tiny.y).toBe(0);
    expect(tiny.width).toBe(0.02);
    expect(tiny.height).toBe(0.02);
  });

  it('maps default stages per member type cleanly', () => {
    expect(defaultStageForMember('footing')).toBe('footing');
    expect(defaultStageForMember('column')).toBe('columns@0');
    expect(defaultStageForMember('column', 2)).toBe('columns@2');
    expect(defaultStageForMember('beam')).toBe('slab-steel@0');
    expect(defaultStageForMember('slab', 1)).toBe('slab-steel@1');
  });

  it('adds marks, logs done entries, removes via undo, and survives importProject validation', () => {
    const sample = createSampleProject();
    const mark = { drawingId: 'a-01', page: 1, x: 0.4, y: 0.45, width: 0.12, height: 0.08 };
    const withMark = addMarkToProjectLinks(
      sample.memberLinks ?? [],
      's2-slab-zone',
      mark,
      'slab-steel@0',
    );
    const withDone = appendDoneToProjectLinks(
      withMark,
      's2-slab-zone',
      { id: 'd-undo-1', date: '2026-12-22', count: 2 },
      'slab-steel@0',
    );
    expect(withDone.find((l) => l.memberId === 's2-slab-zone')?.marks.length).toBeGreaterThan(2);
    expect(withDone.find((l) => l.memberId === 's2-slab-zone')?.done).toContainEqual({
      id: 'd-undo-1',
      date: '2026-12-22',
      count: 2,
    });

    const afterUndo = removeDoneFromProjectLinks(withDone, 's2-slab-zone', 'd-undo-1');
    expect(afterUndo.find((l) => l.memberId === 's2-slab-zone')?.done).toHaveLength(0);

    const updatedProject = { ...sample, memberLinks: withDone };
    const bundle = JSON.stringify({
      schemaVersion: runtime.CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-12-22T08:00:00.000Z',
      project: updatedProject,
    });
    const imported = runtime.importProject(bundle);
    expect(imported.project.memberLinks).toEqual(withDone);
  });

  it('computes visible filtered marks from real estimate.site.member-progress@1 states', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(realWorkerHost());
    const store = runtime.createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    await projectActions(session, async () => {}).loadSample();
    // The beams of the sample are not started, so some are recorded here.
    await session.update((p) => ({
      ...p,
      memberLinks: p.memberLinks?.map((link) =>
        link.memberId === 'b7-beam-design'
          ? { ...link, done: [{ id: 'd1', date: '2026-11-25', count: 12 }] }
          : link,
      ),
    }));
    const sample = session.project;
    expect(sample).not.toBeNull();
    if (!sample) return;
    const rev = sample.revisions.find((r) => r.revisionNumber === sample.currentRevisionNumber);
    const members = rev?.members ?? [];

    const progress = await runMemberProgress(sample);
    expect(progress.available).toBe(true);
    expect(distinctFloorKeys(sample)).toContain('0');

    const a01Marks = buildVisibleMarks(sample, 'a-01', 1, members, progress, {
      floor: 'all',
      type: 'all',
      state: 'all',
    });
    expect(a01Marks.some((m) => m.memberId === 'c3-column-cage')).toBe(true);

    const c3Member = members.find((m) => m.id === 'c3-column-cage');
    const c3Link = sample.memberLinks?.find((l) => l.memberId === 'c3-column-cage');
    expect(c3Member).toBeDefined();
    if (!c3Member) return;
    const info = memberProgressInfo(c3Member, c3Link, progress);
    expect(info.calculated).toBe(true);
    expect(info.done).toBe(14);
    expect(info.state).toBe('in-progress');

    const onlyRemaining = buildVisibleMarks(sample, 's-02', 1, members, progress, {
      floor: 'all',
      type: 'all',
      state: 'remaining',
    });
    expect(onlyRemaining.some((m) => m.memberId === 's2-slab-zone')).toBe(true);
    expect(onlyRemaining.some((m) => m.memberId === 'b7-beam-design')).toBe(false);
  });
});
