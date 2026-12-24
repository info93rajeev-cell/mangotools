import type { SiteStage } from '@mangotools/runtime';
import { cubeAnswered, lowCube, lowCubesUnder } from './cubeResult.ts';
import { addCalendarDays, localTodayIso } from './siteFormat.ts';
import { hasTradePlan } from './stageChecks.ts';
import { expandPredecessorEdges, type SiteStageRecord } from './stageDependencies.ts';
import { seenStages, wallsBefore } from './stageStop.ts';
import { STAGE_PHASES, STAGE_TEMPLATES, stageTemplateById } from './stageStrings.ts';

/**
 * ready: can start now. wait: only days are missing. earlier: other work comes first.
 * stopped: an engineer's check, or a low cube result, holds it.
 */
export type ReadyState = 'ready' | 'wait' | 'earlier' | 'stopped';

export interface StageReadiness {
  state: ReadyState;
  /** Work that must be finished or answered first, nearest first. */
  first: SiteStage[];
  /** The first day this work may start, when only days are missing. */
  notBefore: string | null;
}

export interface FlowSite {
  stages: SiteStage[];
  todayIso?: string;
  /** A house without columns, where the walls carry the slab. */
  wallsCarrySlab?: boolean | undefined;
}

export function storeysOf(stages: readonly SiteStage[]): number {
  return 1 + stages.reduce((top, stage) => Math.max(top, stage.floor ?? 0), 0);
}

const NO_FLOOR = 99;
const phaseRank = new Map(STAGE_PHASES.map((phase, i) => [phase.id, i]));
const templateRank = new Map(STAGE_TEMPLATES.map((template, i) => [template.id, i]));

/** The order a house is built in: phase, then floor by floor, then the work on that floor. */
export function inBuildOrder(stages: readonly SiteStage[]): SiteStage[] {
  const key = (stage: SiteStage) =>
    (phaseRank.get(stageTemplateById(stage.templateId)?.phase ?? 'handover') ?? 9) * 1e6 +
    (stage.floor ?? NO_FLOOR) * 1e3 +
    (templateRank.get(stage.templateId) ?? 999);
  return [...stages].sort((a, b) => key(a) - key(b));
}

/** The rows of one phase: floor by floor, and by planned date inside a floor. */
export function inPhaseOrder<T extends SiteStage>(
  stages: readonly T[],
  startOf: (id: string) => number | undefined,
): T[] {
  const place = new Map(inBuildOrder(stages).map((stage, i) => [stage.id, i]));
  return [...stages].sort((a, b) => {
    const floor = (a.floor ?? NO_FLOOR) - (b.floor ?? NO_FLOOR);
    const date = (startOf(a.id) ?? 0) - (startOf(b.id) ?? 0);
    return floor || date || (place.get(a.id) ?? 0) - (place.get(b.id) ?? 0);
  });
}

export function floorGroups<T extends SiteStage>(
  stages: readonly T[],
): { floor: number | undefined; stages: T[] }[] {
  const groups: { floor: number | undefined; stages: T[] }[] = [];
  for (const stage of stages) {
    const last = groups.at(-1);
    if (last && last.floor === stage.floor) last.stages.push(stage);
    else groups.push({ floor: stage.floor, stages: [stage] });
  }
  return groups;
}

function firstDay(stage: SiteStageRecord, stages: SiteStage[], storeys: number): string | null {
  const byId = new Map(stages.map((item) => [item.id, item]));
  let latest: string | null = null;
  for (const { id, wait } of expandPredecessorEdges(
    stage,
    storeys,
    stage.waitDays,
    hasTradePlan(stages),
  )) {
    const finish = byId.get(id)?.actualFinish;
    if (!finish) continue;
    const day = addCalendarDays(finish, wait);
    if (!latest || day > latest) latest = day;
  }
  return latest;
}

/** Can this stage start, and if not, what comes first. Read before anybody presses a button. */
export function stageReadiness(stage: SiteStageRecord, site: FlowSite): StageReadiness {
  const todayIso = site.todayIso ?? localTodayIso();
  const storeys = storeysOf(site.stages);
  const seen = seenStages(stage, site.stages, Boolean(site.wallsCarrySlab));
  const low = lowCubesUnder(stage, seen, storeys);
  if (low.length) return { state: 'stopped', first: low, notBefore: null };
  const ids = new Set(
    expandPredecessorEdges(stage, storeys, undefined, hasTradePlan(site.stages)).map(
      (edge) => edge.id,
    ),
  );
  const answered = new Set(stage.overrides?.flatMap((item) => item.skipped));
  const open = [
    ...wallsBefore(stage, site.stages, Boolean(site.wallsCarrySlab)),
    ...seen.filter((item) => ids.has(item.id) && item.status !== 'done' && !answered.has(item.id)),
  ];
  if (open.length) {
    const checkOpen = open.some(
      (item) => item.status !== 'not-started' && stageTemplateById(item.templateId)?.hold,
    );
    return { state: checkOpen ? 'stopped' : 'earlier', first: open, notBefore: null };
  }
  const day = firstDay(stage, seen, storeys);
  const allowed = [...ids].every((id) => answered.has(id));
  if (day && day > todayIso && !allowed) return { state: 'wait', first: [], notBefore: day };
  return { state: 'ready', first: [], notBefore: null };
}

/** The stage to work on: something already running, else the first one that can start. */
export function activeSiteStage(
  stages: SiteStage[],
  options: Omit<FlowSite, 'stages'> = {},
): SiteStage | undefined {
  const open = inBuildOrder(stages).filter((stage) => stage.status !== 'done');
  const running = open.find((stage) => stage.status !== 'not-started');
  if (running) return running;
  // Without columns their stage stays open for ever, so it is never the work to do next.
  const needed = open.filter(
    (stage) => !(options.wallsCarrySlab && stage.templateId === 'columns'),
  );
  const states = needed.map((stage) => ({
    stage,
    state: stageReadiness(stage, { ...options, stages }).state,
  }));
  const pick = (state: ReadyState) => states.find((item) => item.state === state)?.stage;
  return pick('ready') ?? pick('wait') ?? pick('stopped') ?? needed[0] ?? open[0];
}

/** The stage after this one, as if this one were finished. */
export function nextOpenStage(
  stages: SiteStage[],
  currentId: string,
  options: Omit<FlowSite, 'stages'> = {},
): SiteStage | undefined {
  const after = stages.map((stage) =>
    stage.id === currentId ? { ...stage, status: 'done' as const } : stage,
  );
  return activeSiteStage(after, options);
}

/** A low result is always shown, also after the answer, so nobody forgets it. */
export function cubeState(stage: SiteStage): 'fine' | 'low' | 'answered' {
  if (!lowCube(stage)) return 'fine';
  return cubeAnswered(stage) ? 'answered' : 'low';
}
