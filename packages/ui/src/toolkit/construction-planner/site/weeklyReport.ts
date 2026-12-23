import {
  BUILD_PART_STEPS,
  type BuildPart,
  type ConstructionProject,
  type SiteStage,
} from '@mangotools/runtime';
import { getPartDisplayName } from '../model/modelActions.ts';
import { zoneLabel } from '../model/modelStrings.ts';
import { lowCubeText, openLowCubes } from './cubeResult.ts';
import { materialName, unitName } from './materialNames.ts';
import { type PictureSheet, sheetText } from './pictureShare.ts';
import type { SiteLedgerOutput, SiteScheduleOutput } from './siteEngineSchemas.ts';
import {
  addCalendarDays,
  calendarDaysBetween,
  formatInr,
  formatSiteDate,
  localTodayIso,
} from './siteFormat.ts';
import { openIssues } from './siteIssues.ts';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import { overrideText, shownOverrides } from './stageStop.ts';
import { floorLabel } from './stageStrings.ts';
import { weeklyReportStrings as wr } from './weeklyReportStrings.ts';

export interface ReportPhotoChoice {
  id: string;
  label: string;
  base64: string;
}

/** More names than this hide the reason for the delay. */
const MAX_LATE = 3;

export interface WeeklyReportData {
  projectName: string;
  weekStart: string;
  weekEnd: string;
  includeMoney: boolean;
  workDone: string[];
  workRunning: string[];
  /** Null when no schedule could be worked out, which is not the same as nothing late. */
  lateItems: { label: string; daysLate: number }[] | null;
  /** How far the whole house is behind the plan. */
  houseDelayDays: number;
  /** Low cube results that no engineer has answered for. */
  lowCubes: string[];
  workerDaysText: string;
  materials: string[];
  moneyPaidText: string | null;
  moneyDueText: string | null;
  openFaults: string[];
  /** Work that went ahead with an engineer's check still open, with who allowed it. */
  skippedChecks: string[];
  nextWeekPlan: string[];
}

export function weekStartMonday(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  const diff = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - diff);
  return dt.toISOString().slice(0, 10);
}

function stageLabel(stage: SiteStage, lang: SiteLanguage, role: 'owner' | 'engineer'): string {
  return stageFullName(stage, lang, role);
}

/** Stages whose forecast dates touch next week, so the plan is not empty while a schedule exists. */
function nextWeekStages(
  project: ConstructionProject,
  schedule: SiteScheduleOutput | null,
  weekStart: string,
  lang: SiteLanguage,
): string[] {
  const start = project.site?.plan?.startDate;
  if (!start || !schedule) return [];
  const from = calendarDaysBetween(start, addCalendarDays(weekStart, 7));
  const due = new Set(
    schedule.items
      .filter((item) => item.forecastStart < from + 7 && item.forecastFinish > from)
      .map((item) => item.id),
  );
  return (project.site?.stages ?? [])
    .filter((stage) => due.has(stage.id) && stage.status !== 'done')
    .map((stage) => stageLabel(stage, lang, project.site?.role ?? 'owner'));
}

export function collectReportPhotos(
  project: ConstructionProject,
  lang: SiteLanguage,
): ReportPhotoChoice[] {
  const choices: ReportPhotoChoice[] = [];
  for (const stage of project.site?.stages ?? []) {
    stage.photos?.forEach((base64, idx) => {
      const label = stageFullName(stage, lang, project.site?.role);
      choices.push({ id: `${stage.id}-${idx}`, label, base64 });
    });
  }
  for (const part of project.buildModel?.parts ?? []) {
    for (const entry of part.log) {
      entry.photos?.forEach((base64, idx) => {
        choices.push({ id: `${entry.id}-${idx}`, label: `${part.mark} (${entry.date})`, base64 });
      });
    }
  }
  for (const issue of project.site?.issues ?? []) {
    issue.photos?.forEach((base64, idx) => {
      choices.push({ id: `${issue.id}-${idx}`, label: `⚠ ${issue.description}`, base64 });
    });
  }
  for (const fault of project.buildModel?.faults ?? []) {
    fault.photos?.forEach((base64, idx) => {
      choices.push({ id: `${fault.id}-${idx}`, label: `⚠ ${fault.description}`, base64 });
    });
  }
  return choices;
}

function computeWorkerDays(
  project: ConstructionProject,
  weekStart: string,
  weekEnd: string,
  lang: SiteLanguage,
): string {
  const book = project.site?.attendance ?? {};
  let total = 0;
  let hasAny = false;
  for (const [date, marks] of Object.entries(book)) {
    if (date < weekStart || date > weekEnd) continue;
    for (const mark of Object.values(marks)) {
      hasAny = true;
      if (mark.status === 'present') total += 1;
      else if (mark.status === 'half') total += 0.5;
    }
  }
  if (!hasAny) return wr.notRecorded[lang];
  return `${total % 1 === 0 ? total : total.toFixed(1)} ${wr.workerDaysUnit[lang]}`;
}

interface DoneItem {
  level: number | undefined;
  text: string;
}

/** One line for each finished piece of work, under its floor. The same words are counted once. */
function linesByFloor(
  items: readonly DoneItem[],
  project: ConstructionProject,
  lang: SiteLanguage,
): string[] {
  const parts = project.buildModel?.parts ?? [];
  const label = (level: number | undefined) => {
    if (level === undefined) return '';
    const known = level < 0 || parts.some((part) => part.level === level);
    return known ? zoneLabel(String(level), parts, lang) : floorLabel(level, lang);
  };
  const floors = new Map<string, Map<string, number>>();
  const rank = (level: number | undefined) => level ?? -9;
  for (const item of [...items].sort((a, b) => rank(a.level) - rank(b.level))) {
    const own = floors.get(label(item.level)) ?? new Map<string, number>();
    own.set(item.text, (own.get(item.text) ?? 0) + 1);
    floors.set(label(item.level), own);
  }
  return [...floors].flatMap(([floor, texts]) => [
    ...(floor ? [`${floor}:`] : []),
    ...[...texts].map(([text, count]) => `• ${text}${count > 1 ? ` × ${count}` : ''}`),
  ]);
}

/** Work whose planned end has passed. The rest of the house is late only because of it. */
function lateWork(
  project: ConstructionProject,
  schedule: SiteScheduleOutput | null,
  today: string,
  lang: SiteLanguage,
): WeeklyReportData['lateItems'] {
  const start = project.site?.plan?.startDate;
  if (!start || !schedule?.items.length) return null;
  const now = calendarDaysBetween(start, today);
  const byId = new Map((project.site?.stages ?? []).map((stage) => [stage.id, stage]));
  return schedule.items
    .flatMap((item) => {
      const stage = byId.get(item.id);
      const late = item.forecastFinish - item.baselineFinish;
      if (!stage || stage.status === 'done' || late <= 0 || item.baselineFinish >= now) return [];
      const label = stageFullName(stage, lang, project.site?.role);
      return [{ label, daysLate: late, planned: item.baselineFinish }];
    })
    .sort((a, b) => a.planned - b.planned)
    .slice(0, MAX_LATE)
    .map(({ label, daysLate }) => ({ label, daysLate }));
}

function collectPartItems(
  project: ConstructionProject,
  weekStart: string,
  weekEnd: string,
  nextStart: string,
  nextEnd: string,
  lang: SiteLanguage,
) {
  const parts = project.buildModel?.parts ?? [];
  const shortName = (part: BuildPart) =>
    getPartDisplayName(part, project.buildModel?.rooms ?? [], lang);
  const name = (part: BuildPart) =>
    `${shortName(part)}, ${zoneLabel(String(part.level), parts, lang)}`;
  const done: DoneItem[] = [];
  const running: string[] = [];
  const plan: string[] = [];
  for (const part of project.buildModel?.parts ?? []) {
    const totalSteps = BUILD_PART_STEPS[part.kind].length;
    if (part.log.some((e) => e.date >= weekStart && e.date <= weekEnd)) {
      if (part.log.length >= totalSteps) done.push({ level: part.level, text: shortName(part) });
      else running.push(`${name(part)} (${part.log.length}/${totalSteps})`);
    }
    if (part.plannedFor && part.plannedFor >= nextStart && part.plannedFor <= nextEnd) {
      plan.push(name(part));
    }
  }
  return { done, running, plan };
}

function collectWorkItems(
  project: ConstructionProject,
  weekStart: string,
  weekEnd: string,
  lang: SiteLanguage,
) {
  const site = project.site;
  const role = site?.role ?? 'owner';
  const workDone: DoneItem[] = [];
  const workRunning: string[] = [];
  for (const st of site?.stages ?? []) {
    const title = stageLabel(st, lang, role);
    const doneThisWeek =
      st.status === 'done' &&
      st.actualFinish &&
      st.actualFinish >= weekStart &&
      st.actualFinish <= weekEnd;
    if (doneThisWeek)
      workDone.push({ level: st.floor, text: stageLabel({ ...st, floor: undefined }, lang, role) });
    else if (st.status === 'in-progress') workRunning.push(`${title} (${st.progressPercent}%)`);
  }
  const parts = collectPartItems(
    project,
    weekStart,
    weekEnd,
    addCalendarDays(weekStart, 7),
    addCalendarDays(weekStart, 13),
    lang,
  );
  return {
    workDone: linesByFloor([...workDone, ...parts.done], project, lang),
    workRunning: [...workRunning, ...parts.running],
    nextWeekPlan: parts.plan,
  };
}

function resolveMoneyTexts(
  project: ConstructionProject,
  ledger: SiteLedgerOutput | null,
  weekLedger: SiteLedgerOutput | null,
  week: { from: string; to: string },
  includeMoney: boolean,
  lang: SiteLanguage,
) {
  if (!includeMoney) return { moneyPaidText: null, moneyDueText: null };
  const site = project.site;
  const inWeek = (date: string) => date >= week.from && date <= week.to;
  const all = [
    ...(site?.workerPayments ?? []),
    ...(site?.expenses ?? []),
    ...(site?.materials ?? []).filter((m) => m.amount),
  ];
  const missing = wr.notRecorded[lang];
  return {
    moneyPaidText:
      weekLedger && all.some((e) => inWeek(e.date)) ? formatInr(weekLedger.cashPaid) : missing,
    moneyDueText: ledger && all.length ? formatInr(ledger.dueToPay) : missing,
  };
}

export function buildWeeklyReportData(opts: {
  project: ConstructionProject;
  weekStart: string;
  includeMoney: boolean;
  schedule: SiteScheduleOutput | null;
  /** The whole project, for what is still to pay. */
  ledger: SiteLedgerOutput | null;
  /** Only the chosen week, for what was paid. */
  weekLedger: SiteLedgerOutput | null;
  lang: SiteLanguage;
  /** Only tests set it. */
  today?: string;
}): WeeklyReportData {
  const { project, includeMoney, schedule, ledger, lang } = opts;
  const weekStart = weekStartMonday(opts.weekStart);
  const weekEnd = addCalendarDays(weekStart, 6);
  const site = project.site;
  const role = site?.role ?? 'owner';
  const { workDone, workRunning, nextWeekPlan } = collectWorkItems(
    project,
    weekStart,
    weekEnd,
    lang,
  );
  const lateItems = lateWork(project, schedule, opts.today ?? localTodayIso(), lang);
  const materials = (site?.materials ?? [])
    .filter((m) => m.kind === 'received' && m.date >= weekStart && m.date <= weekEnd)
    .map((m) => `${materialName(m.material, lang)}: ${m.quantity} ${unitName(m.unit, lang)}`);
  const { moneyPaidText, moneyDueText } = resolveMoneyTexts(
    project,
    ledger,
    opts.weekLedger,
    { from: weekStart, to: weekEnd },
    includeMoney,
    lang,
  );
  const openFaults = (project.buildModel?.faults ?? [])
    .filter((f) => f.status !== 'closed')
    .map((f) => f.description)
    .concat(openIssues(site).map((issue) => issue.description));
  const skippedChecks = shownOverrides(site?.stages ?? [], weekStart).map((stage) =>
    overrideText(stage, lang, role),
  );

  return {
    projectName: project.name,
    weekStart,
    weekEnd,
    includeMoney,
    workDone,
    workRunning,
    lateItems,
    houseDelayDays: Math.max(0, schedule?.delayDays ?? 0),
    lowCubes: openLowCubes(site?.stages ?? []).map((stage) => lowCubeText(stage, lang, role)),
    workerDaysText: computeWorkerDays(project, weekStart, weekEnd, lang),
    materials,
    moneyPaidText,
    moneyDueText,
    openFaults,
    skippedChecks,
    nextWeekPlan: [...nextWeekPlan, ...nextWeekStages(project, schedule, weekStart, lang)],
  };
}

function lateText(report: WeeklyReportData, lang: SiteLanguage): string {
  if (!report.lateItems) return wr.notRecorded[lang];
  const house = report.houseDelayDays ? [wr.houseLateFmt(report.houseDelayDays, lang)] : [];
  const items = report.lateItems.map(
    (i) => `• ${i.label} (${i.daysLate} ${wr.daysLateSuffix[lang]})`,
  );
  if (items.length) items.unshift(`${wr.heldUpBy[lang]}:`);
  return [...house, ...items].join('\n') || wr.emptyLate[lang];
}

/** The report as titled rows, used by the text, the picture and the screen alike. */
export function weeklyReportRows(report: WeeklyReportData, lang: SiteLanguage): [string, string][] {
  const list = (items: string[], empty: string) =>
    items.length > 1 ? items.map((item) => `• ${item}`).join('\n') : (items[0] ?? empty);
  const done = report.workDone.join('\n') || wr.notRecorded[lang];
  const rows: [string, string][] = [
    ...(report.lowCubes.length
      ? [
          [fl.cubeLowShort[lang], [...report.lowCubes, fl.cubeLowTitle[lang]].join('\n')] as [
            string,
            string,
          ],
        ]
      : []),
    [wr.workDone[lang], done],
    [wr.workRunning[lang], list(report.workRunning, wr.notRecorded[lang])],
    [wr.lateWork[lang], lateText(report, lang)],
    [wr.workerDays[lang], report.workerDaysText],
    [wr.materialsReceived[lang], list(report.materials, wr.notRecorded[lang])],
  ];
  if (report.includeMoney) {
    rows.push([wr.moneyPaid[lang], report.moneyPaidText ?? wr.notRecorded[lang]]);
    rows.push([wr.moneyDue[lang], report.moneyDueText ?? wr.notRecorded[lang]]);
  }
  if (report.skippedChecks.length)
    rows.push([st.overrideShown[lang], list(report.skippedChecks, '')]);
  rows.push([wr.openFaults[lang], list(report.openFaults, wr.none[lang])]);
  rows.push([wr.nextWeekPlan[lang], list(report.nextWeekPlan, wr.emptyPlan[lang])]);
  return rows;
}

export function weeklyReportHeading(
  report: WeeklyReportData,
  lang: SiteLanguage,
): [string, string] {
  return [
    `${wr.title[lang]} · ${report.projectName}`,
    `${formatSiteDate(report.weekStart, lang)} – ${formatSiteDate(report.weekEnd, lang)}`,
  ];
}

export function weeklyReportSheet(
  report: WeeklyReportData,
  photos: readonly string[],
  lang: SiteLanguage,
): PictureSheet {
  const [title, sub] = weeklyReportHeading(report, lang);
  return { title, sub, rows: weeklyReportRows(report, lang), photos };
}

export const buildWeeklyReportText = (report: WeeklyReportData, lang: SiteLanguage): string =>
  sheetText(weeklyReportSheet(report, [], lang));
