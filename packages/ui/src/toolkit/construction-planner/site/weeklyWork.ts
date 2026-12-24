import { BUILD_PART_STEPS, type BuildPart, type ConstructionProject } from '@mangotools/runtime';
import { getPartDisplayName } from '../model/modelActions.ts';
import { zoneLabel } from '../model/modelStrings.ts';
import { partMark } from '../model/partLabels.ts';
import { addCalendarDays } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { floorLabel } from './stageStrings.ts';

const STRUCTURE: readonly string[] = ['footing', 'column', 'beam', 'slab'];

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

function collectPartItems(
  project: ConstructionProject,
  weekStart: string,
  weekEnd: string,
  nextStart: string,
  nextEnd: string,
  lang: SiteLanguage,
) {
  const parts = project.buildModel?.parts ?? [];
  // Without its mark one finished column would read as if all columns were finished.
  const shortName = (part: BuildPart) => {
    const own = getPartDisplayName(part, project.buildModel?.rooms ?? [], lang);
    const mark = STRUCTURE.includes(part.kind) ? partMark(part) : '';
    return mark && !own.includes(mark) ? `${own} ${mark}` : own;
  };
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

/** Finished, running and planned work of the week, from the stages and from the 3D record. */
export function collectWorkItems(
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
    const title = stageFullName(st, lang, role);
    const doneThisWeek =
      st.status === 'done' &&
      st.actualFinish &&
      st.actualFinish >= weekStart &&
      st.actualFinish <= weekEnd;
    if (doneThisWeek)
      workDone.push({
        level: st.floor,
        text: stageFullName({ ...st, floor: undefined }, lang, role),
      });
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
