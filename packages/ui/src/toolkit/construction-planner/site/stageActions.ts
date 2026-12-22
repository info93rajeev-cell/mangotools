import type { SiteStage } from '@mangotools/runtime';
import { addCalendarDays, formatSiteDate } from './siteFormat.ts';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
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
    const exists = stage.checksDone.includes(checkId);
    const checksDone = exists
      ? stage.checksDone.filter((id) => id !== checkId)
      : [...stage.checksDone, checkId];
    return { ...stage, checksDone };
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
  const edges = expandPredecessorEdges(stage, storeys);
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
  for (const edge of expandPredecessorEdges(stage, storeys, stage.waitDays)) {
    const parent = byId.get(edge.id);
    if (parent?.status !== 'done' || !parent.actualFinish) continue;
    const readyIso = addCalendarDays(parent.actualFinish, edge.wait);
    if (readyIso <= todayIso) continue;
    const date = formatSiteDate(readyIso, lang);
    pending.push(`${stageFullName(parent, lang, role)} (${st.notBeforePrefix[lang]}: ${date})`);
  }
  return pending;
}

/** Removing slab props early can bring the slab down, so these are stops and not warnings. */
export function propRemovalStop(
  stage: SiteStageRecord,
  stages: SiteStage[],
  storeys: number,
  todayIso: string,
  engineerName: string,
  lang: SiteLanguage,
  role?: SiteRole,
): string | null {
  if (stage.templateId !== 'prop-removal') return null;
  const ownSlab = stages.find((s) => s.id === `slab-concrete@${stage.floor ?? 0}`);
  if (ownSlab && ownSlab.status !== 'done') return st.propSlabNotCastError[lang];
  const waiting = [
    ...unfinishedPredecessors(stage, stages, storeys, lang, role),
    ...waitsNotOver(stage, stages, storeys, todayIso, lang, role),
  ];
  if (waiting.length === 0 || engineerName.trim()) return null;
  return `${st.propEarlyStartError[lang]}: ${waiting.join(', ')}`;
}

export function validateFinishStage(stage: SiteStage, lang: SiteLanguage): string | null {
  const template = stageTemplateById(stage.templateId);
  const checks = template?.checks ?? [];
  const allChecked = checks.every((check) => stage.checksDone.includes(check.id));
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

/** The stage to work on after this one: something already running first, then the next in order. */
export function nextOpenStage(stages: SiteStage[], currentId: string): SiteStage | undefined {
  const others = stages.filter((stage) => stage.id !== currentId && stage.status !== 'done');
  return others.find((stage) => stage.status !== 'not-started') ?? others[0];
}
