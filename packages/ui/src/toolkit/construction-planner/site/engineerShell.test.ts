import * as runtime from '@mangotools/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../../generated/engine-loaders.ts';
import { checkedDrawing } from '../drawingFiles.ts';
import { runMemberProgress } from '../memberProgressAdapter.ts';
import { PlannerSession } from '../plannerSession.ts';
import { projectActions } from '../projectActions.ts';
import { projectSheets } from '../projectModel.ts';
import { createSampleProject, SAMPLE_SHEETS } from '../sampleData.ts';
import { buildVectorDrawingPdf, createSampleDrawingBytes } from '../sampleDrawingAssets.ts';
import { engineerStrings, engineerText } from './engineerStrings.ts';
import { deriveFloorBadge } from './SiteModeBar.tsx';
import { groupForTab, shownTab } from './SiteNavigation.tsx';

function realWorkerHost(): runtime.WorkerHost {
  const handle = runtime.createRequestHandler(engineLoaders, (signal) =>
    runtime.createBrowserContext({ signal }),
  );
  let nextId = 1;
  return {
    async run(operationId, input, params) {
      const res = await handle({ id: nextId++, type: 'run', operationId, input, params });
      if (!res?.ok) {
        return {
          ok: false,
          error: res?.error ?? { code: 'INTERNAL_ERROR', messageKey: 'errors.INTERNAL_ERROR' },
        };
      }
      return { ok: true, value: res.value, warnings: res.warnings };
    },
    dispose() {},
  };
}

describe('EV-1 Engineer Shell & Full Sample Project', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds valid PDF bytes for all 15 sample sheets across 4 categories', async () => {
    const drawings = createSampleDrawingBytes();
    expect(drawings.size).toBe(SAMPLE_SHEETS.length);
    const firstSheet = SAMPLE_SHEETS[0];
    const bytes = drawings.get(firstSheet.id);
    expect(bytes).toBeInstanceOf(ArrayBuffer);
    expect(bytes?.byteLength).toBeGreaterThan(500);

    const file = new File([buildVectorDrawingPdf(firstSheet)], `${firstSheet.id}.pdf`, {
      type: 'application/pdf',
    });
    const verified = await checkedDrawing(file);
    expect(verified.type).toBe('application/pdf');
  });

  it('includes valid memberLinks and site plan on the sample project', () => {
    const sample = createSampleProject();
    expect(sample.site?.role).toBe('engineer');
    expect(sample.site?.plan?.storeys).toBe(4);
    expect(sample.memberLinks?.length).toBeGreaterThanOrEqual(4);
    const parsed = runtime.constructionProjectSchema.safeParse(sample);
    expect(parsed.success).toBe(true);
    expect(sample.memberLinks?.every((link) => link.marks.length > 0)).toBe(true);
    expect(sample.memberLinks?.every((link) => Boolean(link.stageId))).toBe(true);
  });

  it('loads full sample project with all 15 drawing binaries Uploaded in storage', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(realWorkerHost());
    const store = runtime.createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    await projectActions(session, async () => {}).loadSample();

    const loaded = session.project;
    expect(loaded).not.toBeNull();
    expect(loaded?.id.startsWith('sample-')).toBe(true);
    expect(loaded?.revisions).toHaveLength(2);
    expect(loaded?.revisions[1]?.calculationOutput).toBeDefined();

    const checks = await Promise.all(
      (loaded?.drawings ?? []).map(async (drawing) => {
        const bytes = await store.getDrawing(loaded?.id ?? '', drawing.id);
        return bytes ? drawing.id : null;
      }),
    );
    const attached = new Set(checks.filter((id): id is string => id !== null));
    expect(attached.size).toBe(SAMPLE_SHEETS.length);
    const sheets = projectSheets(loaded, attached);
    expect(sheets.every((sheet) => sheet.status === 'Uploaded')).toBe(true);
  });

  it('maps engineering and site tabs deterministically to groups and floor badges', () => {
    expect(shownTab('owner', 'drawings')).toBe('site-drawings');
    expect(shownTab('owner', 'money')).toBe('money');
    expect(shownTab('engineer', 'drawings')).toBe('drawings');
    expect(groupForTab('setup')).toBe('engineering');
    expect(groupForTab('drawings')).toBe('engineering');
    expect(groupForTab('concrete-rebar')).toBe('engineering');
    expect(groupForTab('bbs')).toBe('engineering');
    expect(groupForTab('revisions')).toBe('engineering');
    expect(groupForTab('today')).toBe('site');
    expect(groupForTab('work')).toBe('site');
    expect(groupForTab('labour')).toBe('site');
    expect(groupForTab('materials')).toBe('site');
    expect(groupForTab('money')).toBe('site');

    const proj = createSampleProject();
    expect(deriveFloorBadge(proj, 'hi')).toBe('G+3 · 4 मंज़िल');
    expect(deriveFloorBadge(proj, 'en')).toBe('G+3 · 4 storeys');

    const minimal = {
      ...proj,
      site: runtime.createEmptySite('engineer'),
      overview: undefined,
    };
    expect(deriveFloorBadge(minimal, 'hi')).toBe(engineerText(engineerStrings.floorsUnset, 'hi'));
  });

  it('connects to the real estimate.site.member-progress@1 engine for calculated sample projects', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(realWorkerHost());
    const store = runtime.createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    await projectActions(session, async () => {}).loadSample();

    const result = await runMemberProgress(session.project);
    expect(result.available).toBe(true);
    if (!result.available) return;
    expect(result.uncalculatedMemberIds).toEqual([]);
    expect(result.output.overall.count).toBe(124);
    expect(result.output.overall.done).toBe(38);
    expect(result.output.overall.remaining).toBe(86);
    const footing = result.output.members.find((m) => m.memberId === 'f1-footing-set');
    expect(footing?.done).toBe(12);
    expect(footing?.remaining).toBe(0);

    // Uncalculated projects return uncalculatedMemberIds rather than sending 0 m3 / 0 kg
    const uncalcResult = await runMemberProgress(createSampleProject());
    expect(uncalcResult.available).toBe(false);
    expect(uncalcResult.uncalculatedMemberIds).toHaveLength(4);
  });
});
