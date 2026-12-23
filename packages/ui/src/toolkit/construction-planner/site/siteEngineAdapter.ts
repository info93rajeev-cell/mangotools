import {
  type BillCut,
  getWorkerHost,
  type PartPayment,
  type SiteManagement,
  type SiteStage,
} from '@mangotools/runtime';
import { paise, rupees } from './contract.ts';
import { promises } from './extraWork.ts';
import {
  type HomePlanOutput,
  homePlanOutputSchema,
  type SiteLedgerOutput,
  type SiteScheduleOutput,
  siteLedgerOutputSchema,
  siteScheduleOutputSchema,
} from './siteEngineSchemas.ts';
import { calendarDaysBetween, formatSiteDate } from './siteFormat.ts';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { hasTradePlan } from './stageChecks.ts';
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

function stageActuals(stage: SiteStage, startDate: string) {
  const actual: { startDay?: number; finishDay?: number } = {};
  if (stage.actualStart) actual.startDay = calendarDaysBetween(startDate, stage.actualStart);
  if (stage.actualFinish) actual.finishDay = calendarDaysBetween(startDate, stage.actualFinish);
  return actual;
}

function buildScheduleInput(site: SiteManagement, todayIso: string) {
  const startDate = site.plan?.startDate ?? todayIso;
  const overrides: Record<string, number> = {};
  const waitOverrides: Record<string, number> = {};
  const actuals: Record<string, { startDay?: number; finishDay?: number }> = {};
  for (const stage of site.stages) {
    if (stage.durationDays !== undefined) overrides[stage.id] = stage.durationDays;
    if (stage.waitDays !== undefined) waitOverrides[stage.id] = stage.waitDays;
    if (stage.actualStart || stage.actualFinish) actuals[stage.id] = stageActuals(stage, startDate);
  }
  return {
    storeys: site.plan?.storeys ?? 1,
    overrides,
    waitOverrides,
    propsStayForSlabAbove: true,
    tradePlan: hasTradePlan(site.stages),
    actuals,
    today: Math.max(0, calendarDaysBetween(startDate, todayIso)),
  };
}

const dated = (rows: PartPayment[] | BillCut[]) =>
  rows.map(({ date, amount }) => ({ date, amount }));

function laterPayments(payments: PartPayment[] | undefined) {
  return payments ? { laterPayments: dated(payments) } : {};
}

/** Adds what the contractor is owed, which the ledger engine does not know about. */
function withPromises(output: SiteLedgerOutput, site: SiteManagement): SiteLedgerOutput {
  const { due, later } = promises(site);
  return {
    ...output,
    contractorDue: rupees(due),
    contractorLater: rupees(later),
    dueToPay: rupees((paise(output.dueToPay) ?? 0n) + due),
  };
}

function buildLedgerInput(site: SiteManagement, range?: LedgerDateRange) {
  const budget = site.plan?.totalBudget;
  const attendance = Object.entries(site.attendance).flatMap(([date, byWorker]) =>
    Object.entries(byWorker).map(([workerId, mark]) => ({ date, workerId, ...mark })),
  );
  return {
    workers: site.workers,
    attendance,
    workerPayments: site.workerPayments.map(({ paidVia, ...entry }) => entry),
    materials: site.materials.map(
      ({
        brand,
        grade,
        manufactureYear,
        manufactureWeek,
        photos,
        payments,
        cuts,
        ...movement
      }) => ({
        ...movement,
        ...laterPayments(payments),
        ...(cuts && { laterCredits: dated(cuts) }),
      }),
    ),
    // Agreements are not costs. Each actual payment is already one ordinary expense.
    expenses: site.expenses.map(
      ({
        contractStageId,
        earlyReason,
        extraWorkId,
        paidVia,
        receivedBy,
        reference,
        contractorAdvance,
        payments,
        ...entry
      }) => ({ ...entry, ...laterPayments(payments) }),
    ),
    ...(budget ? { totalBudget: budget } : {}),
    ...(range?.from ? { from: range.from } : {}),
    ...(range?.to ? { to: range.to } : {}),
    ignoreAbsentOvertime: true,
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
    const output = { ...parsed.data, warnings, contractorDue: '0.00', contractorLater: '0.00' };
    return { ok: true, output: withPromises(output, site) };
  } catch {
    return { ok: false, errorMessage: pickText(s.ledgerLoadError, lang) };
  }
}

export interface HomePlanEngineInput {
  builtUpAreaSqFtPerFloor: string;
  storeys: number;
  totalBudget?: string;
  rates?: Record<string, string>;
}

function buildHomePlanPayload(input: HomePlanEngineInput) {
  const cleanRates: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.rates ?? {})) {
    const trimmed = v.trim();
    if (trimmed) cleanRates[k] = trimmed;
  }
  return {
    builtUpAreaSqFtPerFloor: input.builtUpAreaSqFtPerFloor,
    storeys: input.storeys,
    ...(input.totalBudget ? { totalBudget: input.totalBudget } : {}),
    ...(Object.keys(cleanRates).length > 0 ? { rates: cleanRates } : {}),
  };
}

function homePlanFailure(lang: SiteLanguage): EngineResponse<HomePlanOutput> {
  return {
    ok: false,
    errorMessage:
      lang === 'hi'
        ? 'शुरुआती बजट अनुमान नहीं बन सका। कृपया क्षेत्रफल और दरें जाँचें।'
        : 'Could not calculate first-budget ranges. Check area and rates.',
  };
}

export async function runHomePlan(
  input: HomePlanEngineInput,
  lang: SiteLanguage = 'hi',
): Promise<EngineResponse<HomePlanOutput>> {
  try {
    const result = await getWorkerHost().run(
      'estimate.home.plan@1',
      buildHomePlanPayload(input),
      {},
    );
    if (!result.ok) return homePlanFailure(lang);
    const parsed = homePlanOutputSchema.safeParse(result.value);
    if (!parsed.success) return homePlanFailure(lang);
    const warnings = (result.warnings ?? []).map((w) => w.messageKey);
    return { ok: true, output: { ...parsed.data, warnings } };
  } catch {
    return homePlanFailure(lang);
  }
}

export function activeSiteStage(stages: SiteStage[]): SiteStage | undefined {
  return (
    stages.find((stage) => stage.status === 'in-progress' || stage.status === 'blocked') ??
    stages.find((stage) => stage.status !== 'done')
  );
}
