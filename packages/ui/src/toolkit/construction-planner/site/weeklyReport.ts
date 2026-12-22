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
  lateItems: { label: string; daysLate: number }[];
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
  includeMoney: boolean,
  lang: SiteLanguage,
) {
  if (!includeMoney) return { moneyPaidText: null, moneyDueText: null };
  const site = project.site;
  const hasMoney = Boolean(
    site &&
      (site.workerPayments.length > 0 ||
        site.expenses.length > 0 ||
        site.materials.some((m) => m.amount)),
  );
  if (!ledger || !hasMoney) {
    return { moneyPaidText: wr.notRecorded[lang], moneyDueText: wr.notRecorded[lang] };
  }
  return { moneyPaidText: formatInr(ledger.cashPaid), moneyDueText: formatInr(ledger.dueToPay) };
}

export function buildWeeklyReportData(opts: {
  project: ConstructionProject;
  weekStart: string;
  includeMoney: boolean;
  schedule: SiteScheduleOutput | null;
  ledger: SiteLedgerOutput | null;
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
  const lateItems = (schedule?.items ?? [])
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
  const { moneyPaidText, moneyDueText } = resolveMoneyTexts(project, ledger, includeMoney, lang);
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

export function buildWeeklyReportText(report: WeeklyReportData, lang: SiteLanguage): string {
  const lines = [
    `${wr.title[lang]} · ${report.projectName}`,
    `${formatSiteDate(report.weekStart, lang)} – ${formatSiteDate(report.weekEnd, lang)}`,
    '',
    `${wr.workDone[lang]}: ${report.workDone.length ? report.workDone.join(', ') : wr.notRecorded[lang]}`,
    `${wr.workRunning[lang]}: ${report.workRunning.length ? report.workRunning.join(', ') : wr.notRecorded[lang]}`,
    `${wr.lateWork[lang]}: ${
      report.lateItems.length
        ? report.lateItems
            .map((i) => `${i.label} (${i.daysLate} ${wr.daysLateSuffix[lang]})`)
            .join(', ')
        : wr.emptyLate[lang]
    }`,
    `${wr.workerDays[lang]}: ${report.workerDaysText}`,
    `${wr.materialsReceived[lang]}: ${report.materials.length ? report.materials.join(', ') : wr.notRecorded[lang]}`,
  ];
  if (report.includeMoney) {
    lines.push(`${wr.moneyPaid[lang]}: ${report.moneyPaidText ?? wr.notRecorded[lang]}`);
    lines.push(`${wr.moneyDue[lang]}: ${report.moneyDueText ?? wr.notRecorded[lang]}`);
  }
  lines.push(
    `${wr.openFaults[lang]}: ${report.openFaults.length ? report.openFaults.join(', ') : wr.none[lang]}`,
    `${wr.nextWeekPlan[lang]}: ${report.nextWeekPlan.length ? report.nextWeekPlan.join(', ') : wr.emptyPlan[lang]}`,
  );
  return lines.join('\n');
}

export function renderWeeklyReportJpeg(
  report: WeeklyReportData,
  lang: SiteLanguage,
): string | null {
  try {
    const textLines = buildWeeklyReportText(report, lang).split('\n');
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = Math.max(420, 120 + textLines.length * 38);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1665f5';
    ctx.fillRect(0, 0, canvas.width, 16);
    ctx.fillStyle = '#0b1736';
    textLines.forEach((line, idx) => {
      ctx.font = idx === 0 ? 'bold 28px sans-serif' : '20px sans-serif';
      ctx.fillText(line.slice(0, 72), 40, 70 + idx * 36);
    });
    return canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

export async function shareWeeklyReport(
  report: WeeklyReportData,
  lang: SiteLanguage,
): Promise<'shared' | 'downloaded-copied' | 'copied' | 'failed'> {
  const text = buildWeeklyReportText(report, lang);
  const dataUrl = renderWeeklyReportJpeg(report, lang);
  const fileName = `weekly-report-${report.weekStart}.jpg`;
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  let file: File | null = null;
  if (dataUrl) {
    try {
      const bin = atob(dataUrl.split(',')[1] ?? '');
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      file = new File([bytes], fileName, { type: 'image/jpeg' });
    } catch {
      file = null;
    }
  }
  if (nav?.share && file && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ title: wr.title[lang], text, files: [file] });
      return 'shared';
    } catch {
      /* fallback */
    }
  }
  let copied = false;
  try {
    await nav?.clipboard?.writeText(text);
    copied = true;
  } catch {
    copied = false;
  }
  if (dataUrl) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    a.click();
    return copied ? 'downloaded-copied' : 'failed';
  }
  return copied ? 'copied' : 'failed';
}
