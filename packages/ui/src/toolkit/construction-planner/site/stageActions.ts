import type { SiteStage } from '@mangotools/runtime';
import { isPour } from './pourChecks.ts';
import { addCalendarDays, formatSiteDate } from './siteFormat.ts';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import { hasTradePlan, isTicked, toggleTick } from './stageChecks.ts';
import {
  defaultWaitDays,
  expandPredecessorEdges,
  type SiteStageRecord,
  stageFullName,
} from './stageDependencies.ts';
import { stageTemplateById } from './stageStrings.ts';

export function toggleStageCheck(
  stages: SiteStage[],
  stageId: string,
  checkId: string,
): SiteStage[] {
  return stages.map((stage) => {
    if (stage.id !== stageId) return stage;
    return { ...stage, checksDone: toggleTick(stage.checksDone, checkId) };
  });
}

export function unfinishedPredecessors(
  stage: SiteStage,
  stages: SiteStage[],
  storeys: number,
  lang: SiteLanguage,
  role?: SiteRole,
): string[] {
  const byId = new Map(stages.map((s) => [s.id, s]));
  const edges = expandPredecessorEdges(stage, storeys, undefined, hasTradePlan(stages));
  const names: string[] = [];
  for (const edge of edges) {
    const parent = byId.get(edge.id);
    if (parent && parent.status !== 'done') {
      names.push(stageFullName(parent, lang, role));
    }
  }
  return Array.from(new Set(names));
}

/** Finished predecessors whose waiting period has not passed yet, each with its earliest date. */
export function waitsNotOver(
  stage: SiteStageRecord,
  stages: SiteStage[],
  storeys: number,
  todayIso: string,
  lang: SiteLanguage,
  role?: SiteRole,
): string[] {
  const byId = new Map(stages.map((s) => [s.id, s]));
  const pending: string[] = [];
  const edges = expandPredecessorEdges(stage, storeys, stage.waitDays, hasTradePlan(stages));
  for (const edge of edges) {
    const parent = byId.get(edge.id);
    if (parent?.status !== 'done' || !parent.actualFinish) continue;
    const readyIso = addCalendarDays(parent.actualFinish, edge.wait);
    if (readyIso <= todayIso) continue;
    const date = formatSiteDate(readyIso, lang);
    pending.push(`${stageFullName(parent, lang, role)} (${st.notBeforePrefix[lang]}: ${date})`);
  }
  return pending;
}

export function validateFinishStage(stage: SiteStage, lang: SiteLanguage): string | null {
  const template = stageTemplateById(stage.templateId);
  const checks = template?.checks ?? [];
  const allChecked = checks.every((check) => isTicked(stage.checksDone, check.id));
  if (!allChecked) return st.holdFinishChecksError[lang];
  if (template?.hold && !(stage.holdPointConfirmedBy ?? '').trim()) {
    return st.holdFinishEngineerError[lang];
  }
  return null;
}

function parseOptionalDays(raw: string, errorText: string): { value?: number; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  if (!/^\d+$/.test(trimmed)) return { error: errorText };
  const n = Number(trimmed);
  if (n < 0 || n > 3650) return { error: errorText };
  return { value: n };
}

export function validateStageTiming(
  stage: SiteStageRecord,
  durationInput: string,
  waitInput: string,
  engineerName: string,
  lang: SiteLanguage,
): { durationDays?: number; waitDays?: number; error?: string } {
  const template = stageTemplateById(stage.templateId);
  const dur = parseOptionalDays(durationInput, st.invalidWaitOrDurationError[lang]);
  if (dur.error) return { error: dur.error };

  const wait = parseOptionalDays(waitInput, st.invalidWaitOrDurationError[lang]);
  if (wait.error) return { error: wait.error };

  if (stage.templateId === 'prop-removal' && wait.value !== undefined && wait.value < 7)
    return { error: st.waitDaysTooFew[lang] };
  if (
    stage.templateId === 'prop-removal' &&
    wait.value !== undefined &&
    wait.value < 14 &&
    !engineerName.trim()
  ) {
    return { error: st.waitDaysEngineerRule[lang] };
  }

  const defaultDur = template?.days ?? 5;
  const defaultWait = defaultWaitDays(stage.templateId);
  return {
    ...(dur.value !== undefined && (dur.value !== defaultDur || stage.durationDays !== undefined)
      ? { durationDays: dur.value }
      : {}),
    ...(wait.value !== undefined && (wait.value !== defaultWait || stage.waitDays !== undefined)
      ? { waitDays: wait.value }
      : {}),
  };
}

export function updateOneStage(
  stages: SiteStageRecord[],
  stageId: string,
  updater: (stage: SiteStageRecord) => SiteStageRecord,
): SiteStageRecord[] {
  return stages.map((stage) => (stage.id === stageId ? updater(stage) : stage));
}

export function stageDateText(isoDate: string, lang: SiteLanguage): string {
  return formatSiteDate(isoDate, lang);
}

/** A finished pour that was opened again. Its date is kept, because props and curing depend on it. */
export const isReopenedPour = (stage: SiteStage): boolean =>
  stage.status !== 'done' && isPour(stage) && Boolean(stage.actualFinish);

export function reopenStage(stage: SiteStageRecord): SiteStageRecord {
  const { actualFinish, ...rest } = stage;
  const kept = isPour(stage) && actualFinish ? { actualFinish } : {};
  return { ...rest, ...kept, status: 'in-progress' };
}

/** Takes back a start by mistake. Ticks, notes and photos stay; only the start itself goes. */
export function undoStageStart(stage: SiteStageRecord): SiteStageRecord {
  if (stage.status === 'done' || isReopenedPour(stage)) return stage;
  const { actualStart: _, ...rest } = stage;
  return { ...rest, status: 'not-started', progressPercent: 0 };
}
