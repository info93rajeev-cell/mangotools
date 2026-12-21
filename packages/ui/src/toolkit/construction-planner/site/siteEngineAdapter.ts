import { getWorkerHost, type SiteManagement, type SiteStage } from '@mangotools/runtime';
import {
  buildLedgerFixture,
  buildScheduleFixture,
  type SiteLedgerOutput,
  type SiteScheduleOutput,
} from './siteEngineFixture.ts';
import { calendarDaysBetween } from './siteFormat.ts';

export interface EngineResult<T> {
  output: T;
  source: 'engine' | 'fixture';
}

function isUnknownOperation(error: { code: string; details?: unknown }): boolean {
  if (error.code !== 'INTERNAL_ERROR') return false;
  if (!error.details || typeof error.details !== 'object') return false;
  return (error.details as { reason?: unknown }).reason === 'unknown-operation';
}

function buildScheduleInput(site: SiteManagement, todayIso: string) {
  const startDate = site.plan?.startDate ?? todayIso;
  const overrides: Record<string, number> = {};
  const actuals: Record<string, { startDay?: number; finishDay?: number }> = {};
  for (const stage of site.stages) {
    if (stage.durationDays !== undefined) overrides[stage.id] = stage.durationDays;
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
  return {
    storeys: site.plan?.storeys ?? 1,
    overrides,
    actuals,
    today: Math.max(0, calendarDaysBetween(startDate, todayIso)),
  };
}

function buildLedgerInput(site: SiteManagement) {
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
  };
}

export async function runSiteSchedule(
  site: SiteManagement,
  todayIso: string,
): Promise<EngineResult<SiteScheduleOutput>> {
  const storeys = site.plan?.storeys ?? 1;
  const fallback = (): EngineResult<SiteScheduleOutput> => ({
    output: buildScheduleFixture(storeys, site.stages),
    source: 'fixture',
  });
  if (typeof Worker === 'undefined') return fallback();
  const result = await getWorkerHost().run(
    'estimate.site.schedule@1',
    buildScheduleInput(site, todayIso),
    {},
  );
  if (result.ok) return { output: result.value as SiteScheduleOutput, source: 'engine' };
  if (isUnknownOperation(result.error)) return fallback();
  return fallback();
}

export async function runSiteLedger(site: SiteManagement): Promise<EngineResult<SiteLedgerOutput>> {
  const fallback = (): EngineResult<SiteLedgerOutput> => ({
    output: buildLedgerFixture(site),
    source: 'fixture',
  });
  if (typeof Worker === 'undefined') return fallback();
  const result = await getWorkerHost().run('estimate.site.ledger@1', buildLedgerInput(site), {});
  if (result.ok) return { output: result.value as SiteLedgerOutput, source: 'engine' };
  if (isUnknownOperation(result.error)) return fallback();
  return fallback();
}

export function activeSiteStage(stages: SiteStage[]): SiteStage | undefined {
  return (
    stages.find((stage) => stage.status === 'in-progress' || stage.status === 'blocked') ??
    stages.find((stage) => stage.status !== 'done')
  );
}
