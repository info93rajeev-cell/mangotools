import { getWorkerHost, type SiteManagement, type SiteStage } from '@mangotools/runtime';
import {
  type SiteLedgerOutput,
  type SiteScheduleOutput,
  siteLedgerOutputSchema,
  siteScheduleOutputSchema,
} from './siteEngineSchemas.ts';
import { calendarDaysBetween, formatSiteDate } from './siteFormat.ts';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { stageTemplateById } from './stageStrings.ts';

export type EngineResponse<T> = { ok: true; output: T } | { ok: false; errorMessage: string };

export interface LedgerDateRange {
  from?: string;
  to?: string;
}

function stageLabel(stage: SiteStage, lang: SiteLanguage): string {
  const tpl = stageTemplateById(stage.templateId);
  return stage.customName ?? (tpl ? tpl[lang] : stage.templateId);
}

function validateStageActualDates(
  site: SiteManagement,
  startDate: string,
  lang: SiteLanguage,
): string | null {
  for (const stage of site.stages) {
    const name = stageLabel(stage, lang);
    if (stage.actualStart && stage.actualStart < startDate) {
      return `${pickText(s.actualBeforeStartError, lang)} (${name}: ${formatSiteDate(stage.actualStart, lang)} < ${formatSiteDate(startDate, lang)})`;
    }
    if (stage.actualFinish && stage.actualFinish < startDate) {
      return `${pickText(s.actualBeforeStartError, lang)} (${name}: ${formatSiteDate(stage.actualFinish, lang)} < ${formatSiteDate(startDate, lang)})`;
    }
    if (stage.actualStart && stage.actualFinish && stage.actualFinish < stage.actualStart) {
      return `${pickText(s.actualBeforeStartError, lang)} (${name})`;
    }
  }
  return null;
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
          ? { startDay: calendarDaysBetween(startDate, stage.actualStart) }
          : {}),
        ...(stage.actualFinish
          ? { finishDay: calendarDaysBetween(startDate, stage.actualFinish) }
          : {}),
      };
    }
  }
  // Send stage.waitDays as waitOverrides once #450 is merged to main.
  return {
    storeys: site.plan?.storeys ?? 1,
    overrides,
    actuals,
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
  lang: SiteLanguage = 'hi',
): Promise<EngineResponse<SiteScheduleOutput>> {
  const startDate = site.plan?.startDate ?? todayIso;
  const dateError = validateStageActualDates(site, startDate, lang);
  if (dateError) return { ok: false, errorMessage: dateError };
  try {
    const result = await getWorkerHost().run(
      'estimate.site.schedule@1',
      buildScheduleInput(site, todayIso),
      {},
    );
    if (!result.ok) {
      return { ok: false, errorMessage: pickText(s.scheduleLoadError, lang) };
    }
    const parsed = siteScheduleOutputSchema.safeParse(result.value);
    if (!parsed.success) {
      return { ok: false, errorMessage: pickText(s.scheduleLoadError, lang) };
    }
    return { ok: true, output: parsed.data };
  } catch {
    return { ok: false, errorMessage: pickText(s.scheduleLoadError, lang) };
  }
}

export async function runSiteLedger(
  site: SiteManagement,
  range?: LedgerDateRange,
  lang: SiteLanguage = 'hi',
): Promise<EngineResponse<SiteLedgerOutput>> {
  try {
    const result = await getWorkerHost().run(
      'estimate.site.ledger@1',
      buildLedgerInput(site, range),
      {},
    );
    if (!result.ok) {
      return { ok: false, errorMessage: pickText(s.ledgerLoadError, lang) };
    }
    const parsed = siteLedgerOutputSchema.safeParse(result.value);
    if (!parsed.success) {
      return { ok: false, errorMessage: pickText(s.ledgerLoadError, lang) };
    }
    const warnings = (result.warnings ?? []).map((w) => w.messageKey);
    return { ok: true, output: { ...parsed.data, warnings } };
  } catch {
    return { ok: false, errorMessage: pickText(s.ledgerLoadError, lang) };
  }
}

export function activeSiteStage(stages: SiteStage[]): SiteStage | undefined {
  return (
    stages.find((stage) => stage.status === 'in-progress' || stage.status === 'blocked') ??
    stages.find((stage) => stage.status !== 'done')
  );
}
