import type { SiteStage } from '@mangotools/runtime';
import { calendarDaysBetween } from './siteFormat.ts';

type PourKind = 'footing' | 'column' | 'beam' | 'slab';

/** The checks that must be ticked before each kind of concrete is poured. */
const BEFORE_POUR: readonly { template: string; kinds: PourKind[]; checks: string[] }[] = [
  { template: 'footing', kinds: ['footing'], checks: ['footing-steel', 'footing-cover'] },
  { template: 'columns', kinds: ['column'], checks: ['column-steel', 'column-plumb'] },
  { template: 'slab-steel', kinds: ['beam', 'slab'], checks: ['props', 'slab-bars', 'slab-cover'] },
];

/** Pours whose steel and shuttering an engineer has not passed yet, by floor. */
export function uninspectedPours(stages: readonly SiteStage[]) {
  return stages.flatMap((stage) => {
    const rule = BEFORE_POUR.find((item) => item.template === stage.templateId);
    if (!rule || stage.status === 'done') return [];
    const signed = Boolean(stage.holdPointConfirmedBy?.trim());
    // The slab check is a stage of its own and must be finished. The others end after the pour.
    const passed = rule.template !== 'slab-steel' && signed;
    if (passed && rule.checks.every((id) => stage.checksDone.includes(id))) return [];
    return rule.kinds.map((kind) => ({ kind, level: stage.floor ?? 0 }));
  });
}

const POUR_STAGES = ['footing', 'plinth', 'columns', 'slab-concrete'];
export const isPour = (stage: SiteStage) => POUR_STAGES.includes(stage.templateId);
export const CUBE_STAGES = ['footing', 'slab-concrete'];
export const CURING_DAYS = { ordinary: 7, blended: 10 } as const;

export interface PourFollowUp {
  curing: { stage: SiteStage; day: number }[];
  cubes: { stage: SiteStage; due: 'day7' | 'day28' }[];
}

/** The cube report that is due and not written down yet. */
function cubeDue(stage: SiteStage, age: number): 'day7' | 'day28' | null {
  if (!CUBE_STAGES.includes(stage.templateId) || stage.cubeResults?.day28) return null;
  if (age >= 28) return 'day28';
  return age >= 7 && !stage.cubeResults?.day7 ? 'day7' : null;
}

/** What a finished pour still needs: water for the first days, then its cube results. */
export function pourFollowUp(stages: readonly SiteStage[], todayIso: string): PourFollowUp {
  const out: PourFollowUp = { curing: [], cubes: [] };
  for (const stage of stages) {
    // A pour that was opened again to change its records keeps its date, so it still needs water.
    const cast = stage.actualFinish;
    if (!cast || cast > todayIso || !POUR_STAGES.includes(stage.templateId)) continue;
    const age = calendarDaysBetween(cast, todayIso);
    if (age < CURING_DAYS.blended) out.curing.push({ stage, day: age + 1 });
    const due = cubeDue(stage, age);
    if (due) out.cubes.push({ stage, due });
  }
  return out;
}
