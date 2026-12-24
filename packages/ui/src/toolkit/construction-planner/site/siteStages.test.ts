import * as runtime from '@mangotools/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../../generated/engine-loaders.ts';
import { runSiteSchedule } from './siteEngineAdapter.ts';
import {
  toggleStageCheck,
  unfinishedPredecessors,
  validateFinishStage,
  validateStageTiming,
  waitsNotOver,
} from './stageActions.ts';
import { createSiteStages } from './stageBuilder.ts';
import { stageReferences, stageTemplateFor } from './stageCatalogEngineer.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import { nextOpenStage } from './stageOrder.ts';
import { STAGE_TEMPLATES } from './stageStrings.ts';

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

import { pourFollowUp } from './pourChecks.ts';
import { seenStages, shownOverrides, stageStop, wallsBefore } from './stageStop.ts';

describe('CP-6 stage workflow and safety rules', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends a changed wait to the schedule engine', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockImplementation(realEstimateWorkerHost);
    const stages = createSiteStages(1).map((s) =>
      s.id === 'prop-removal@0' ? { ...s, waitDays: 21 } : s,
    );
    const plan = { builtUpAreaSqFtPerFloor: '1000', storeys: 1, startDate: '2026-12-01' };
    const site = { ...runtime.createEmptySite('owner'), plan, stages };
    const result = await runSiteSchedule(site, '2026-12-01', 'en');
    if (!result.ok) throw new Error(result.errorMessage);
    const prop = result.output.items.find((item) => item.id === 'prop-removal@0');
    expect([prop?.baselineStart, prop?.baselineFinish]).toEqual([128, 129]);
  });

  it('reports props as too early until the full wait after the slab has passed', () => {
    const stages = createSiteStages(1).map((s) =>
      s.id === 'slab-concrete@0'
        ? { ...s, status: 'done' as const, actualFinish: '2027-01-10' }
        : s,
    ) as SiteStageRecord[];
    const prop = stages.find((s) => s.id === 'prop-removal@0');
    if (!prop) throw new Error('Missing stage');
    expect(waitsNotOver(prop, stages, 1, '2027-01-13', 'en')[0]).toContain('not before');
    expect(waitsNotOver(prop, stages, 1, '2027-01-23', 'en')).toHaveLength(1);
    expect(waitsNotOver(prop, stages, 1, '2027-01-24', 'en')).toEqual([]);
    const longer = { ...prop, waitDays: 21 };
    expect(waitsNotOver(longer, stages, 1, '2027-01-24', 'en')).toHaveLength(1);
  });

  it('stops prop removal for an uncast slab, and until the slab above is ready', () => {
    const cast = (ids: string[]) =>
      createSiteStages(2).map((s) =>
        ids.includes(s.id) ? { ...s, status: 'done' as const, actualFinish: '2027-01-10' } : s,
      ) as SiteStageRecord[];
    const stop = (stages: SiteStageRecord[], today: string) => {
      const prop = stages.find((s) => s.id === 'prop-removal@0');
      if (!prop) throw new Error('Missing stage');
      return stageStop(prop, { stages, storeys: 2, todayIso: today, lang: 'en' });
    };
    expect(stop(cast([]), '2027-03-01')).toMatchObject({ skipped: [] });
    expect(stop(cast([]), '2027-03-01')?.text).toContain('not recorded as cast');
    const lowerOnly = cast(['slab-concrete@0']);
    expect(stop(lowerOnly, '2027-03-01')?.text).toContain('too early');
    const both = cast(['slab-concrete@0', 'slab-concrete@1']);
    expect(stop(both, '2027-01-23')?.names[0]).toContain('not before');
    expect(stop(both, '2027-01-24')).toBeNull();
    // Nobody can allow it in the first week. After that only a signed answer lets it pass.
    expect(stop(both, '2027-01-16')).toMatchObject({ skipped: [], needsCube: false });
    expect(stop(both, '2027-01-17')).toMatchObject({ needsCube: true });
    const answer = {
      date: '2027-01-17',
      by: 'A. Verma',
      reason: 'Cubes passed',
      skipped: ['slab-concrete@0', 'slab-concrete@1'],
      cubeStrength: '22',
    };
    const signed = both.map((s) => (s.id === 'prop-removal@0' ? { ...s, overrides: [answer] } : s));
    expect(stop(signed, '2027-01-17')).toBeNull();
    expect(stop(signed, '2027-01-16')).not.toBeNull();
  });

  it('stops a pour until its steel inspection is finished, and keeps showing a skipped one', () => {
    const stages = createSiteStages(1) as SiteStageRecord[];
    const pour = stages.find((s) => s.id === 'slab-concrete@0');
    if (!pour) throw new Error('Missing stage');
    const site = { stages, storeys: 1, todayIso: '2027-01-10', lang: 'en' as const };
    expect(stageStop(pour, site)).toMatchObject({ skipped: ['slab-steel@0'], needsCube: false });
    const answer = {
      date: '2027-01-10',
      by: 'A. Verma',
      reason: 'Checked by phone',
      skipped: ['slab-steel@0'],
    };
    const went = { ...pour, overrides: [answer] };
    expect(stageStop(went, site)).toBeNull();
    const all = stages.map((s) => (s.id === pour.id ? went : s));
    expect(shownOverrides(all, '2027-02-01').map((s) => s.id)).toEqual(['slab-concrete@0']);
    const later = all.map((s) => (s.id === 'slab-steel@0' ? { ...s, status: 'done' as const } : s));
    expect(shownOverrides(later, '2027-02-01')).toEqual([]);
    // Closed later, but it still belongs in the report of its own week.
    expect(shownOverrides(later, '2027-01-04')).toHaveLength(1);
  });

  it('builds walls before the slab in a house without columns', () => {
    const stages = createSiteStages(1) as SiteStageRecord[];
    const find = (id: string) => stages.find((s) => s.id === id) as SiteStageRecord;
    const bricks = find('brickwork@0');
    const slab = find('slab-steel@0');
    const site = { storeys: 1, todayIso: '2027-01-10', lang: 'en' as const };
    expect(stageStop(bricks, { ...site, stages })).not.toBeNull();
    expect(stageStop(bricks, { ...site, stages: seenStages(bricks, stages, true) })).toBeNull();
    expect(stageStop(slab, { ...site, stages: seenStages(slab, stages, true) })).toBeNull();
    expect(wallsBefore(slab, stages, true).map((s) => s.id)).toEqual(['brickwork@0']);
    expect(wallsBefore(slab, stages, false)).toEqual([]);
  });

  it('asks for curing and cube results after a pour', () => {
    const stages = createSiteStages(1).map((s) =>
      s.id === 'slab-concrete@0'
        ? { ...s, status: 'done' as const, actualFinish: '2027-01-01' }
        : s,
    ) as SiteStageRecord[];
    expect(pourFollowUp(stages, '2027-01-03').curing[0]?.day).toBe(3);
    expect(pourFollowUp(stages, '2027-01-03').cubes).toEqual([]);
    expect(pourFollowUp(stages, '2027-01-12')).toMatchObject({
      curing: [],
      cubes: [{ due: 'day7' }],
    });
    expect(pourFollowUp(stages, '2027-02-01').cubes[0]?.due).toBe('day28');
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

describe('wording by role and next stage', () => {
  it('has engineer wording for every stage and check, with the same ids', () => {
    for (const plain of STAGE_TEMPLATES) {
      const tech = stageTemplateFor(plain.id, 'engineer');
      expect(tech?.checks.map((check) => check.id)).toEqual(plain.checks.map((check) => check.id));
      expect(stageReferences(plain.id, 'engineer')).toBeTruthy();
      expect(tech?.hi).not.toBe(plain.hi);
      for (const [i, check] of plain.checks.entries())
        expect(tech?.checks[i]?.en, check.id).not.toBe(check.en);
      expect(stageTemplateFor(plain.id, 'owner')).toBe(plain);
    }
  });

  it('offers running work first, then the next stage in order', () => {
    const stages = createSiteStages(1);
    expect(nextOpenStage(stages, 'design')?.id).toBe('approvals');
    const running = stages.map((stage) =>
      stage.id === 'layout' ? { ...stage, status: 'in-progress' as const } : stage,
    );
    expect(nextOpenStage(running, 'design')?.id).toBe('layout');
  });
});
