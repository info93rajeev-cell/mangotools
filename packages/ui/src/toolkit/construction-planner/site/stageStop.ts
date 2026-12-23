import type { SiteStage } from '@mangotools/runtime';
import { addCalendarDays, calendarDaysBetween, formatSiteDate } from './siteFormat.ts';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { unfinishedPredecessors, waitsNotOver } from './stageActions.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import {
  expandPredecessorEdges,
  type SiteStageRecord,
  stageFullName,
} from './stageDependencies.ts';
import { stageTemplateById } from './stageStrings.ts';

/** IS 456 cl. 11.3.1: no slab prop comes out before 7 days, whoever signs for it. */
export const MIN_PROP_DAYS = 7;

export interface StageStop {
  text: string;
  /** Empty when nobody can let the work go ahead. */
  skipped: string[];
  names: string[];
  needsCube: boolean;
}

interface Site {
  stages: SiteStage[];
  storeys: number;
  todayIso: string;
  lang: SiteLanguage;
  role?: SiteRole | undefined;
}

const blocked = (text: string): StageStop => ({ text, skipped: [], names: [], needsCube: false });

function propStop(stage: SiteStageRecord, site: Site): StageStop | null {
  const { stages, storeys, todayIso, lang, role } = site;
  const slab = stages.find((s) => s.id === `slab-concrete@${stage.floor ?? 0}`);
  if (slab && slab.status !== 'done') return blocked(st.propSlabNotCastError[lang]);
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
  return { text: st.propEarlyStartError[lang], skipped, names, needsCube: true };
}

/** An engineer's check that is still open before this stage covers it up. */
function inspectionStop(stage: SiteStageRecord, site: Site): StageStop | null {
  const ids = new Set(expandPredecessorEdges(stage, site.storeys).map((edge) => edge.id));
  const open = site.stages.filter(
    (s) => ids.has(s.id) && s.status !== 'done' && stageTemplateById(s.templateId)?.hold,
  );
  if (!open.length) return null;
  return {
    text: st.inspectionStop[site.lang],
    skipped: open.map((s) => s.id),
    names: open.map((s) => stageFullName(s, site.lang, site.role)),
    needsCube: false,
  };
}

/** What stops this stage from starting or finishing, unless an engineer already answered for it. */
export function stageStop(stage: SiteStageRecord, site: Site): StageStop | null {
  const stop =
    stage.templateId === 'prop-removal' ? propStop(stage, site) : inspectionStop(stage, site);
  if (!stop?.skipped.length) return stop;
  const answered = stage.overrides?.some((item) =>
    stop.skipped.every((id) => item.skipped.includes(id)),
  );
  return answered ? null : stop;
}

/** Stages that went ahead while the check they skipped is still open. Shown until it is done. */
export function openOverrides(stages: SiteStage[]): SiteStage[] {
  const open = new Set(stages.filter((s) => s.status !== 'done').map((s) => s.id));
  return stages.filter((stage) =>
    stage.overrides?.some((item) => item.skipped.some((id) => open.has(id))),
  );
}
