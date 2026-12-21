import { describe, expect, it } from 'vitest';
import { buildScheduleFixture } from './siteEngineFixture.ts';
import {
  toggleStageCheck,
  unfinishedPredecessors,
  validateFinishStage,
  validateStageTiming,
} from './stageActions.ts';
import { createSiteStages } from './stageBuilder.ts';
import type { SiteStageRecord } from './stageDependencies.ts';

describe('CP-6 stage workflow and safety rules', () => {
  it('computes baseline schedule and honours waitDays override on prop-removal@0', () => {
    const stages = createSiteStages(1) as SiteStageRecord[];
    const base = buildScheduleFixture(1, stages);
    expect(base.baselineTotalDays).toBe(200);
    const propBase = base.items.find((i) => i.id === 'prop-removal@0');
    expect([propBase?.baselineStart, propBase?.baselineFinish]).toEqual([121, 122]);

    const extended = stages.map((st) =>
      st.id === 'prop-removal@0' ? { ...st, waitDays: 21 } : st,
    );
    const shifted = buildScheduleFixture(1, extended);
    const propShifted = shifted.items.find((i) => i.id === 'prop-removal@0');
    expect([propShifted?.baselineStart, propShifted?.baselineFinish]).toEqual([128, 129]);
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
