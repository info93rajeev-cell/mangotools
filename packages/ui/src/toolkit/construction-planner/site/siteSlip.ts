import type { SiteIssue, SiteManagement } from '@mangotools/runtime';
import type { PictureSheet } from './pictureShare.ts';
import { formatSiteDate } from './siteFormat.ts';
import { openIssues } from './siteIssues.ts';
import { siteSlipStrings as sl } from './siteSlipStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageTemplateFor } from './stageCatalogEngineer.ts';
import { type SiteStageRecord, stageFullName } from './stageDependencies.ts';
import type { FlowSite } from './stageOrder.ts';
import { stageReadiness } from './stageOrder.ts';

/** Kept as plain words in the project, so a fault can name its trade in any language. */
export const TRADES = [
  'mason',
  'bar-bender',
  'carpenter',
  'plumber',
  'electrician',
  'painter',
  'tiler',
] as const;
export type Trade = (typeof TRADES)[number];

const STAGE_TRADE: Record<string, Trade> = {
  footing: 'mason',
  plinth: 'mason',
  columns: 'bar-bender',
  'slab-steel': 'bar-bender',
  'slab-concrete': 'mason',
  'prop-removal': 'carpenter',
  brickwork: 'mason',
  'inside-plaster': 'mason',
  'outside-plaster': 'mason',
  wiring: 'electrician',
  fittings: 'electrician',
  flooring: 'tiler',
  'doors-windows': 'carpenter',
  'inside-paint': 'painter',
  'outside-paint': 'painter',
  'outside-works': 'plumber',
};

/** The usual trade of a stage. Pipes and wires share one stage, so there it stays open. */
export const stageTrade = (templateId: string): Trade | '' => STAGE_TRADE[templateId] ?? '';

export function tradeName(trade: string | undefined, lang: SiteLanguage): string {
  const known = TRADES.find((item) => item === trade);
  return known ? sl.trades[known][lang] : (trade ?? '');
}

const bullets = (lines: readonly string[]) => lines.map((line) => `• ${line}`).join('\n');

function issueLine(issue: SiteIssue, lang: SiteLanguage): string {
  return `${issue.description} (${formatSiteDate(issue.date, lang)})`;
}

/** Open faults that belong to this stage or trade, never those of another trade. */
export function slipIssues(site: SiteManagement, stageId: string, trade: string): SiteIssue[] {
  return openIssues(site).filter((issue) =>
    issue.trade && trade ? issue.trade === trade : issue.stageId === stageId,
  );
}

/** What one worker needs for one stage: place, days, open checks and faults. Never money. */
export function stageSlip(opts: {
  projectName: string;
  site: SiteManagement;
  stage: SiteStageRecord;
  flow: FlowSite;
  /** Planned first and last day, when a plan exists. */
  dates: { start: string; finish: string } | null;
  trade: string;
  worker: string;
  today: string;
  lang: SiteLanguage;
}): PictureSheet {
  const { site, stage, flow, dates, trade, lang } = opts;
  const checks = stageTemplateFor(stage.templateId, site.role)?.checks ?? [];
  const open = checks.filter((check) => !stage.checksDone.includes(check.id));
  const first = stage.status === 'not-started' ? stageReadiness(stage, flow).first : [];
  const issues = slipIssues(site, stage.id, trade);
  const who = [opts.worker.trim(), tradeName(trade, lang)].filter(Boolean).join(' · ');
  const rows: [string, string][] = [
    [sl.work[lang], stageFullName(stage, lang, site.role)],
    ...(who ? [[sl.forWhom[lang], who] as [string, string]] : []),
  ];
  if (dates) {
    const days = [dates.start, dates.finish].map((day) => formatSiteDate(day, lang)).join(' – ');
    rows.push([sl.days[lang], days]);
  }
  if (first.length)
    rows.push([sl.first[lang], bullets(first.map((s) => stageFullName(s, lang, site.role)))]);
  if (open.length) rows.push([sl.checks[lang], bullets(open.map((check) => check[lang]))]);
  if (issues.length) rows.push([sl.faults[lang], bullets(issues.map((i) => issueLine(i, lang)))]);
  return {
    title: `${sl.title[lang]} · ${opts.projectName}`,
    sub: `${sl.sentOn[lang]}: ${formatSiteDate(opts.today, lang)}`,
    rows,
    photos: [],
  };
}

/** One fault for the person who repairs it, with its photos. */
export function issueSlip(
  projectName: string,
  site: SiteManagement,
  issue: SiteIssue,
  lang: SiteLanguage,
): PictureSheet {
  const stage = site.stages.find((item) => item.id === issue.stageId);
  const who = tradeName(issue.trade, lang);
  const rows: [string, string][] = [
    [sl.fault[lang], issue.description],
    ...(who ? [[sl.forWhom[lang], who] as [string, string]] : []),
    ...(stage ? [[sl.work[lang], stageFullName(stage, lang, site.role)] as [string, string]] : []),
  ];
  return {
    title: `${sl.faultTitle[lang]} · ${projectName}`,
    sub: `${sl.writtenOn[lang]}: ${formatSiteDate(issue.date, lang)}`,
    rows,
    photos: issue.photos ?? [],
  };
}
