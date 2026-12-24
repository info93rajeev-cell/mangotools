import type { SiteStage } from '@mangotools/runtime';
import type { SiteLanguage } from './siteStrings.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import { hasTradePlan } from './stageChecks.ts';
import { expandPredecessorEdges, stageFullName } from './stageDependencies.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';

/**
 * Grades for reinforced concrete. Until a grade is known the lowest one gives the limits, so that
 * a very weak result is still caught. The page asks for the real grade before it takes a result.
 */
export const CONCRETE_GRADES = ['M20', 'M25', 'M30', 'M35', 'M40', 'M45', 'M50'] as const;

export const concreteGrade = (stage: Pick<SiteStage, 'concreteGrade'>): string =>
  stage.concreteGrade ?? CONCRETE_GRADES[0];

/** The strength the grade stands for, in N/mm²: M25 is 25. */
export const gradeStrength = (stage: Pick<SiteStage, 'concreteGrade'>): number =>
  Number(concreteGrade(stage).slice(1));

export interface CubeLimits {
  day7: number;
  day28: number;
  /** 70% of the grade: below this no early prop removal is recorded. */
  props: number;
}

/** The limits below which a result is low. An engineer must confirm them for the site. */
export function cubeLimits(stage: Pick<SiteStage, 'concreteGrade'>): CubeLimits {
  const fck = gradeStrength(stage);
  return { day7: (fck * 65) / 100, day28: fck - 3, props: (fck * 70) / 100 };
}

export interface LowCube {
  day: 'day7' | 'day28';
  value: string;
  limit: number;
}

/** The low result of this pour, or null. The 28-day result decides as soon as it is written. */
export function lowCube(stage: SiteStage): LowCube | null {
  const { day7, day28 } = stage.cubeResults ?? {};
  const limits = cubeLimits(stage);
  if (day28) {
    return Number(day28) < limits.day28
      ? { day: 'day28', value: day28, limit: limits.day28 }
      : null;
  }
  if (!day7 || Number(day7) >= limits.day7) return null;
  return { day: 'day7', value: day7, limit: limits.day7 };
}

/** An engineer answered for exactly this result. A new number needs a new answer. */
export function cubeAnswered(stage: SiteStage): boolean {
  const low = lowCube(stage);
  return Boolean(
    low &&
      stage.overrides?.some(
        (item) => item.skipped.includes(stage.id) && item.cubeStrength === low.value,
      ),
  );
}

/** Pours with a low result that nobody has answered for in writing. */
export const openLowCubes = (stages: readonly SiteStage[]): SiteStage[] =>
  stages.filter((stage) => lowCube(stage) && !cubeAnswered(stage));

/** "Slab concreting · Ground floor (G): 8 N/mm² in 28 days, must be 17 or more" */
export function lowCubeText(stage: SiteStage, lang: SiteLanguage, role?: SiteRole): string {
  const low = lowCube(stage);
  const name = stageFullName(stage, lang, role);
  return low ? `${name}: ${fl.cubeLowFmt(low.value, low.day, low.limit, lang)}` : name;
}

/** Work that puts load on the building, or takes its support away. */
const LOADING_WORK = [
  'plinth',
  'columns',
  'slab-steel',
  'slab-concrete',
  'prop-removal',
  'brickwork',
  'roof-waterproofing',
];

/** Every stage that this one stands on, however far down. */
function allBefore(stage: SiteStage, stages: readonly SiteStage[], storeys: number): Set<string> {
  const byId = new Map(stages.map((item) => [item.id, item]));
  const seen = new Set<string>();
  const queue = [stage];
  for (let item = queue.pop(); item; item = queue.pop()) {
    for (const { id } of expandPredecessorEdges(item, storeys, undefined, hasTradePlan(stages))) {
      const before = byId.get(id);
      if (!before || seen.has(id)) continue;
      seen.add(id);
      queue.push(before);
    }
  }
  return seen;
}

/** Low pours under this work. Props under a low slab stay in, and nothing is built above it. */
export function lowCubesUnder(
  stage: SiteStage,
  stages: readonly SiteStage[],
  storeys: number,
): SiteStage[] {
  if (!LOADING_WORK.includes(stage.templateId)) return [];
  const low = openLowCubes(stages).filter((pour) => pour.id !== stage.id);
  if (!low.length) return [];
  const before = allBefore(stage, stages, storeys);
  const isAbove = (pour: SiteStage) =>
    stage.templateId === 'prop-removal' ||
    stage.floor === undefined ||
    pour.floor === undefined ||
    stage.floor > pour.floor;
  return low.filter((pour) => before.has(pour.id) && isAbove(pour));
}

/** The lab reminder in one full sentence, with the work it belongs to. */
export function cubeReminder(
  stage: SiteStage,
  due: 'day7' | 'day28',
  lang: SiteLanguage,
  role?: SiteRole,
): string {
  return fl.cubeReminderFmt(stageFullName(stage, lang, role), due === 'day7' ? 7 : 28, lang);
}
