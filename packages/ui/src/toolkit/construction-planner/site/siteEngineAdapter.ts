import { getWorkerHost, type SiteManagement, type SiteStage } from '@mangotools/runtime';
import {
  buildLedgerFixture,
  buildScheduleFixture,
  type SiteLedgerOutput,
  type SiteScheduleOutput,
} from './siteEngineFixture.ts';
import { calendarDaysBetween } from './siteFormat.ts';
import type { SiteStageRecord } from './stageDependencies.ts';

export interface EngineResult<T> {
  output: T;
  source: 'engine' | 'fixture';
}

export interface LedgerDateRange {
  from?: string;
  to?: string;
}

function extractActuals(stages: SiteStageRecord[], startDate: string) {
  const actuals: Record<string, { startDay?: number; finishDay?: number }> = {};
  for (const stage of stages) {
    if (stage.actualStart || stage.actualFinish) {
      actuals[stage.id] = {
        ...(stage.actualStart
          ? { startDay: Math.max(0, calendarDaysBetween(startDate, stage.actualStart)) }
          : {}),
        ...(stage.actualFinish
          ? { finishDay: Math.max(0, calendarDaysBetween(startDate, stage.actualFinish)) }
          : {}),
      };
    }
  }
  return actuals;
}

function buildScheduleInput(site: SiteManagement, todayIso: string, includeWaitOverrides: boolean) {
  const startDate = site.plan?.startDate ?? todayIso;
  const overrides: Record<string, number> = {};
  const waitOverrides: Record<string, number> = {};
  const stages = site.stages as SiteStageRecord[];
  for (const stage of stages) {
    if (stage.durationDays !== undefined) overrides[stage.id] = stage.durationDays;
    if (stage.waitDays !== undefined) waitOverrides[stage.id] = stage.waitDays;
  }
  return {
    storeys: site.plan?.storeys ?? 1,
    overrides,
    ...(includeWaitOverrides && Object.keys(waitOverrides).length > 0 ? { waitOverrides } : {}),
    actuals: extractActuals(stages, startDate),
    today: Math.max(0, calendarDaysBetween(startDate, todayIso)),
  };
}

function buildLedgerInput(site: SiteManagement, range?: LedgerDateRange) {
  const attendance = Object.entries(site.attendance).flatMap(([date, byWorker]) =>
    Object.entries(byWorker).map(([workerId, mark]) => ({ date, workerId, ...mark })),
  );
  return {
    workers: site.workers,
    attendance,
    workerPayments: site.workerPayments,
    materials: site.materials,
    expenses: site.expenses,
    ...(site.plan?.totalBudget ? { totalBudget: site.plan.totalBudget } : {}),
    ...(range?.from ? { from: range.from } : {}),
    ...(range?.to ? { to: range.to } : {}),
  };
}

export async function runSiteSchedule(
  site: SiteManagement,
  todayIso: string,
): Promise<EngineResult<SiteScheduleOutput>> {
  const storeys = site.plan?.storeys ?? 1;
  const startDate = site.plan?.startDate ?? todayIso;
  const stages = site.stages as SiteStageRecord[];
  const actuals = extractActuals(stages, startDate);
  const todayDay = Math.max(0, calendarDaysBetween(startDate, todayIso));
  const fallback = (): EngineResult<SiteScheduleOutput> => ({
    output: buildScheduleFixture(storeys, stages, actuals, todayDay),
    source: 'fixture',
  });
  if (typeof Worker === 'undefined') return fallback();

  const hasWaitOverrides = stages.some((stage) => stage.waitDays !== undefined);
  const result = await getWorkerHost().run(
    'estimate.site.schedule@1',
    buildScheduleInput(site, todayIso, hasWaitOverrides),
    {},
  );
  if (result.ok) {
    return { output: result.value as SiteScheduleOutput, source: 'engine' };
  }
  return fallback();
}

export async function runSiteLedger(
  site: SiteManagement,
  range?: LedgerDateRange,
): Promise<EngineResult<SiteLedgerOutput>> {
  const fallback = (): EngineResult<SiteLedgerOutput> => ({
    output: buildLedgerFixture(site, range),
    source: 'fixture',
  });
  if (typeof Worker === 'undefined') return fallback();

  const result = await getWorkerHost().run(
    'estimate.site.ledger@1',
    buildLedgerInput(site, range),
    {},
  );
  if (result.ok) {
    const raw = result.value as Omit<SiteLedgerOutput, 'warnings'>;
    const warnings = (result.warnings ?? []).map((w) => w.messageKey);
    return { output: { ...raw, warnings }, source: 'engine' };
  }
  return fallback();
}

export function activeSiteStage(stages: SiteStage[]): SiteStage | undefined {
  return (
    stages.find((stage) => stage.status === 'in-progress' || stage.status === 'blocked') ??
    stages.find((stage) => stage.status !== 'done')
  );
}
