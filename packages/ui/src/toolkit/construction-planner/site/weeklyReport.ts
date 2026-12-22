import { BUILD_PART_STEPS, type ConstructionProject, type SiteStage } from '@mangotools/runtime';
import type { SiteLedgerOutput, SiteScheduleOutput } from './siteEngineSchemas.ts';
import { addCalendarDays, formatInr, formatSiteDate } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageTemplateFor } from './stageCatalogEngineer.ts';
import { weeklyReportStrings as wr } from './weeklyReportStrings.ts';

export interface ReportPhotoChoice {
  id: string;
  label: string;
  base64: string;
}

export interface WeeklyReportData {
  projectName: string;
  weekStart: string;
  weekEnd: string;
  includeMoney: boolean;
  workDone: string[];
  workRunning: string[];
  /** Null when no schedule could be worked out, which is not the same as nothing late. */
  lateItems: { label: string; daysLate: number }[] | null;
  workerDaysText: string;
  materials: string[];
  moneyPaidText: string | null;
  moneyDueText: string | null;
  openFaults: string[];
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
  if (stage.customName) return stage.customName;
  const tpl = stageTemplateFor(stage.templateId, role);
  return tpl ? tpl[lang] : stage.templateId;
}

export function collectReportPhotos(project: ConstructionProject): ReportPhotoChoice[] {
  const choices: ReportPhotoChoice[] = [];
  for (const part of project.buildModel?.parts ?? []) {
    for (const entry of part.log) {
      entry.photos?.forEach((base64, idx) => {
        choices.push({ id: `${entry.id}-${idx}`, label: `${part.mark} (${entry.date})`, base64 });
      });
    }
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

function collectPartItems(
  project: ConstructionProject,
  weekStart: string,
  weekEnd: string,
  nextStart: string,
  nextEnd: string,
) {
  const done: string[] = [];
  const running: string[] = [];
  const plan: string[] = [];
  for (const part of project.buildModel?.parts ?? []) {
    const totalSteps = BUILD_PART_STEPS[part.kind].length;
    if (part.log.some((e) => e.date >= weekStart && e.date <= weekEnd)) {
      if (part.log.length >= totalSteps) done.push(part.mark);
      else running.push(`${part.mark} (${part.log.length}/${totalSteps})`);
    }
    if (part.plannedFor && part.plannedFor >= nextStart && part.plannedFor <= nextEnd) {
      plan.push(part.mark);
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
  const workDone: string[] = [];
  const workRunning: string[] = [];
  for (const st of site?.stages ?? []) {
    const title = stageLabel(st, lang, role);
    const doneThisWeek =
      st.status === 'done' &&
      st.actualFinish &&
      st.actualFinish >= weekStart &&
      st.actualFinish <= weekEnd;
    if (doneThisWeek) workDone.push(title);
    else if (st.status === 'in-progress') workRunning.push(`${title} (${st.progressPercent}%)`);
  }
  const parts = collectPartItems(
    project,
    weekStart,
    weekEnd,
    addCalendarDays(weekStart, 7),
    addCalendarDays(weekStart, 13),
  );
  return {
    workDone: [...workDone, ...parts.done],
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
}): WeeklyReportData {
  const { project, includeMoney, schedule, ledger, lang } = opts;
  const weekStart = weekStartMonday(opts.weekStart);
  const weekEnd = addCalendarDays(weekStart, 6);
  const site = project.site;
  const role = site?.role ?? 'owner';
  const stageById = new Map((site?.stages ?? []).map((st) => [st.id, st]));
  const { workDone, workRunning, nextWeekPlan } = collectWorkItems(
    project,
    weekStart,
    weekEnd,
    lang,
  );
  const lateItems = !schedule?.items.length
    ? null
    : schedule.items
        .filter((item) => item.forecastFinish > item.baselineFinish)
        .map((item) => {
          const st = stageById.get(item.id);
          return {
            label: st ? stageLabel(st, lang, role) : item.templateId,
            daysLate: item.forecastFinish - item.baselineFinish,
          };
        });
  const materials = (site?.materials ?? [])
    .filter((m) => m.kind === 'received' && m.date >= weekStart && m.date <= weekEnd)
    .map((m) => `${m.material}: ${m.quantity} ${m.unit}`);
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
    .map((f) => f.description);

  return {
    projectName: project.name,
    weekStart,
    weekEnd,
    includeMoney,
    workDone,
    workRunning,
    lateItems,
    workerDaysText: computeWorkerDays(project, weekStart, weekEnd, lang),
    materials,
    moneyPaidText,
    moneyDueText,
    openFaults,
    nextWeekPlan,
  };
}

/** The report as titled rows, used by the text, the picture and the screen alike. */
export function weeklyReportRows(report: WeeklyReportData, lang: SiteLanguage): [string, string][] {
  const list = (items: string[], empty: string) => (items.length ? items.join(', ') : empty);
  const late = report.lateItems?.map(
    (i) => `${i.label} (${i.daysLate} ${wr.daysLateSuffix[lang]})`,
  );
  const rows: [string, string][] = [
    [wr.workDone[lang], list(report.workDone, wr.notRecorded[lang])],
    [wr.workRunning[lang], list(report.workRunning, wr.notRecorded[lang])],
    [wr.lateWork[lang], late ? list(late, wr.emptyLate[lang]) : wr.notRecorded[lang]],
    [wr.workerDays[lang], report.workerDaysText],
    [wr.materialsReceived[lang], list(report.materials, wr.notRecorded[lang])],
  ];
  if (report.includeMoney) {
    rows.push([wr.moneyPaid[lang], report.moneyPaidText ?? wr.notRecorded[lang]]);
    rows.push([wr.moneyDue[lang], report.moneyDueText ?? wr.notRecorded[lang]]);
  }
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

export function buildWeeklyReportText(report: WeeklyReportData, lang: SiteLanguage): string {
  const rows = weeklyReportRows(report, lang).map(([title, value]) => `${title}: ${value}`);
  return [...weeklyReportHeading(report, lang), '', ...rows].join('\n');
}
