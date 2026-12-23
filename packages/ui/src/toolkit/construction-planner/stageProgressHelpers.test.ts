import * as runtime from '@mangotools/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../generated/engine-loaders.ts';
import { runMemberProgress } from './memberProgressAdapter.ts';
import { PlannerSession } from './plannerSession.ts';
import { projectActions } from './projectActions.ts';
import {
  ensureDefaultStageLinks,
  setMemberStageLink,
  stageMembersSummary,
  unfinishedPartsForStage,
} from './stageProgressHelpers.ts';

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

describe('EV-4 Stage Progress Helpers & Engine Integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('assigns default stage links by memberType without clobbering existing marks or stageId', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(realWorkerHost());
    const store = runtime.createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    await projectActions(session, async () => {}).loadSample();
    const project = session.project;
    expect(project).not.toBeNull();
    const rev = project?.revisions.find((r) => r.revisionNumber === project.currentRevisionNumber);
    const members = rev?.members ?? [];

    const first = members[0];
    expect(first).toBeDefined();
    const stripped = (project?.memberLinks ?? []).filter((l) => l.memberId !== first.id);
    const repaired = ensureDefaultStageLinks(stripped, members);

    const added = repaired.find((l) => l.memberId === first.id);
    expect(added?.stageId).toBe(
      first.memberType === 'footing'
        ? 'footing'
        : first.memberType === 'column'
          ? 'columns@0'
          : 'slab-steel@0',
    );
    expect(added?.marks).toEqual([]);

    const moved = setMemberStageLink(repaired, first, 'columns@1');
    expect(moved.find((l) => l.memberId === first.id)?.stageId).toBe('columns@1');
  });

  it('summarizes stage parts and unfinished warnings using real estimate.site.member-progress@1', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(realWorkerHost());
    const store = runtime.createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    await projectActions(session, async () => {}).loadSample();
    const project = session.project;
    expect(project).not.toBeNull();
    if (!project) return;

    const progress = await runMemberProgress(project);
    expect(progress.available).toBe(true);

    const footingRows = stageMembersSummary(project, 'footing', progress);
    expect(footingRows.length).toBeGreaterThan(0);
    expect(footingRows[0]?.calculated).toBe(true);
    expect(footingRows[0]?.concreteRemainingM3).toMatch(/^\d+\.\d{3}$/);
    expect(footingRows[0]?.steelRemainingKg).toMatch(/^\d+\.\d{3}$/);

    const unfinished = unfinishedPartsForStage(project, 'columns@1', progress);
    expect(unfinished.length).toBeGreaterThan(0);
    expect(unfinished[0]?.remaining).toBeGreaterThan(0);
  });
});
