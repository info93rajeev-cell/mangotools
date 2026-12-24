import type { SiteStage } from '@mangotools/runtime';
import { lowCubesUnder, lowCubeText } from './cubeResult.ts';
import { addCalendarDays, calendarDaysBetween, formatSiteDate } from './siteFormat.ts';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { unfinishedPredecessors, waitsNotOver } from './stageActions.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import { hasTradePlan } from './stageChecks.ts';
import {
  expandPredecessorEdges,
  type SiteStageRecord,
  stageFullName,
} from './stageDependencies.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import { stageTemplateById } from './stageStrings.ts';

/** IS 456 cl. 11.3.1: no slab prop comes out before 7 days, whoever signs for it. */
export const MIN_PROP_DAYS = 7;

export interface StageStop {
  text: string;
  /** Empty when nobody can let the work go ahead. */
  skipped: string[];
  names: string[];
  needsCube: boolean;
  /** Work to finish or answer first, so the person can be taken there. */
  first: SiteStage[];
  /** The slab whose grade decides how strong the cubes must be. */
  slab?: SiteStage | undefined;
}

interface Site {
  stages: SiteStage[];
  storeys: number;
  todayIso: string;
  lang: SiteLanguage;
  role?: SiteRole | undefined;
}

const blocked = (text: string, first: SiteStage[] = []): StageStop => ({
  text,
  skipped: [],
  names: [],
  needsCube: false,
  first,
});

/** A low cube result under this work. The way on is the engineer's answer in that pour. */
function cubeStop(stage: SiteStageRecord, site: Site): StageStop | null {
  const low = lowCubesUnder(stage, site.stages, site.storeys);
  if (!low.length) return null;
  return {
    ...blocked(fl.cubeLowTitle[site.lang], low),
    names: low.map((pour) => lowCubeText(pour, site.lang, site.role)),
  };
}

function propStop(stage: SiteStageRecord, site: Site): StageStop | null {
  const { stages, storeys, todayIso, lang, role } = site;
  const slab = stages.find((s) => s.id === `slab-concrete@${stage.floor ?? 0}`);
  if (slab && slab.status !== 'done') return blocked(st.propSlabNotCastError[lang], [slab]);
  const cast = slab?.actualFinish;
  if (cast && calendarDaysBetween(cast, todayIso) < MIN_PROP_DAYS) {
    const first = formatSiteDate(addCalendarDays(cast, MIN_PROP_DAYS), lang);
    return blocked(`${st.propNeverBefore[lang]} ${first}`);
  }
  const names = [
    ...unfinishedPredecessors(stage, stages, storeys, lang, role),
    ...waitsNotOver(stage, stages, storeys, todayIso, lang, role),
  ];
  if (!names.length) return null;
  const skipped = expandPredecessorEdges(stage, storeys).map((edge) => edge.id);
  const first = stages.filter((s) => skipped.includes(s.id) && s.status !== 'done');
  return { text: st.propEarlyStartError[lang], skipped, names, needsCube: true, first, slab };
}

/** An engineer's check that is still open before this stage covers it up. */
function inspectionStop(stage: SiteStageRecord, site: Site): StageStop | null {
  const edges = expandPredecessorEdges(stage, site.storeys, undefined, hasTradePlan(site.stages));
  const ids = new Set(edges.map((edge) => edge.id));
  const open = site.stages.filter(
    (s) => ids.has(s.id) && s.status !== 'done' && stageTemplateById(s.templateId)?.hold,
  );
  if (!open.length) return null;
  return {
    text: st.inspectionStop[site.lang],
    skipped: open.map((s) => s.id),
    names: open.map((s) => stageFullName(s, site.lang, site.role)),
    needsCube: false,
    first: open,
  };
}

/** What stops this stage from starting or finishing, unless an engineer already answered for it. */
export function stageStop(stage: SiteStageRecord, site: Site): StageStop | null {
  const low = cubeStop(stage, site);
  if (low) return low;
  const stop =
    stage.templateId === 'prop-removal' ? propStop(stage, site) : inspectionStop(stage, site);
  if (!stop?.skipped.length) return stop;
  const answered = stage.overrides?.some((item) =>
    stop.skipped.every((id) => item.skipped.includes(id)),
  );
  return answered ? null : stop;
}

/**
 * Exceptions people must see: a skipped check that is still open, and anything an engineer
 * allowed or corrected since the given day, such as props taken out early.
 */
export function shownOverrides(stages: SiteStage[], since: string): SiteStage[] {
  const open = new Set(stages.filter((s) => s.status !== 'done').map((s) => s.id));
  return stages
    .filter((stage) =>
      stage.overrides?.some(
        (item) => item.date >= since || item.skipped.some((id) => open.has(id)),
      ),
    )
    .sort(
      (a, b) => Number(b.templateId === 'prop-removal') - Number(a.templateId === 'prop-removal'),
    );
}

/** One line for a list: who allowed it, why, and the cube strength if one was asked for. */
export function overrideText(
  stage: SiteStage,
  lang: SiteLanguage,
  role?: SiteRole,
  last = stage.overrides?.at(-1),
): string {
  if (!last) return stageFullName(stage, lang, role);
  const cube = last.cubeStrength ? `, ${last.cubeStrength} N/mm²` : '';
  return `${stageFullName(stage, lang, role)} (${last.by}: ${last.reason}${cube})`;
}

/**
 * In a house without columns the walls carry the slab: brickwork does not wait for props, and
 * the columns stage is not needed. Returns the stages as this stage should see them.
 */
export function seenStages(
  stage: SiteStageRecord,
  stages: SiteStage[],
  wallsCarrySlab: boolean,
): SiteStage[] {
  if (!wallsCarrySlab) return stages;
  const skip = stage.templateId === 'brickwork' ? 'prop-removal' : 'columns';
  return stages.map((s) => {
    if (s.templateId !== skip || s.status === 'done') return s;
    return { ...s, status: 'done' as const, actualFinish: undefined };
  });
}

/** The walls that must stand before this slab, in a house without columns. */
export function wallsBefore(stage: SiteStageRecord, stages: SiteStage[], wallsCarrySlab: boolean) {
  const onWalls = ['slab-steel', 'slab-concrete'].includes(stage.templateId);
  if (!wallsCarrySlab || !onWalls) return [];
  return stages.filter(
    (s) => s.templateId === 'brickwork' && s.floor === stage.floor && s.status !== 'done',
  );
}
