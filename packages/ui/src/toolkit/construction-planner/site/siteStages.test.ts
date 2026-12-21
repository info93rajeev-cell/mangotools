import * as runtime from '@mangotools/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../../generated/engine-loaders.ts';
import { runSiteSchedule } from './siteEngineAdapter.ts';
import {
  toggleStageCheck,
  unfinishedPredecessors,
  validateFinishStage,
  validateStageTiming,
} from './stageActions.ts';
import { createSiteStages } from './stageBuilder.ts';
import type { SiteStageRecord } from './stageDependencies.ts';

function realEstimateWorkerHost(): runtime.WorkerHost {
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

describe('CP-6 stage workflow and safety rules', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('computes real baseline schedule and honours duration override via engine', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockImplementation(realEstimateWorkerHost);
    const stages = createSiteStages(1) as SiteStageRecord[];
    const site: runtime.SiteManagement = {
      ...runtime.createEmptySite('owner'),
      plan: { builtUpAreaSqFtPerFloor: '1000', storeys: 1, startDate: '2026-12-01' },
      stages,
    };
    const baseRes = await runSiteSchedule(site, '2026-12-01', 'en');
    expect(baseRes.ok).toBe(true);
    if (baseRes.ok) {
      expect(baseRes.output.baselineTotalDays).toBe(200);
      const propBase = baseRes.output.items.find((i) => i.id === 'prop-removal@0');
      expect([propBase?.baselineStart, propBase?.baselineFinish]).toEqual([121, 122]);
    }

    const extended: runtime.SiteManagement = {
      ...site,
      stages: stages.map((st) => (st.id === 'columns@0' ? { ...st, durationDays: 20 } : st)),
    };
    const shifted = await runSiteSchedule(extended, '2026-12-01', 'en');
    expect(shifted.ok).toBe(true);
    if (shifted.ok) {
      expect(shifted.output.forecastTotalDays).toBe(215);
    }
  });

  it('requires all checks and manual engineer name before finishing a hold stage', () => {
    const stages = createSiteStages(1);
    const approvals = stages.find((s) => s.id === 'approvals');
    if (!approvals) throw new Error('Missing approvals stage');

    expect(validateFinishStage(approvals, 'hi')).toContain('सभी जाँच');

    let ticked = stages;
    for (const checkId of ['title', 'permit', 'contract']) {
      ticked = toggleStageCheck(ticked, 'approvals', checkId);
    }
    const updated = ticked.find((s) => s.id === 'approvals');
    if (!updated) throw new Error('Missing updated approvals');
    expect(validateFinishStage(updated, 'en')).toContain('engineer');

    expect(validateFinishStage({ ...updated, holdPointConfirmedBy: 'R. Sharma' }, 'en')).toBeNull();
  });

  it('blocks prop-removal waitDays below 14 unless an engineer name is provided', () => {
    const propRemoval = createSiteStages(1).find(
      (s) => s.id === 'prop-removal@0',
    ) as SiteStageRecord;
    const blocked = validateStageTiming(propRemoval, '1', '10', '', 'hi');
    expect(blocked.error).toContain('14 दिन');

    const allowedWithEng = validateStageTiming(propRemoval, '1', '10', 'A. Verma', 'en');
    expect(allowedWithEng.error).toBeUndefined();
    expect(allowedWithEng.waitDays).toBe(10);

    const longerWait = validateStageTiming(propRemoval, '1', '21', '', 'en');
    expect(longerWait.error).toBeUndefined();
    expect(longerWait.waitDays).toBe(21);
  });

  it('lists unfinished predecessors by stage name before early start', () => {
    const stages = createSiteStages(2);
    const columns1 = stages.find((s) => s.id === 'columns@1');
    if (!columns1) throw new Error('Missing columns@1');
    const missing = unfinishedPredecessors(columns1, stages, 2, 'en');
    expect(missing.length).toBeGreaterThanOrEqual(2);
    expect(missing.join(' ')).toContain('Slab concreting');
  });
});
