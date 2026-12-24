import type { SiteStage } from '@mangotools/runtime';
import type { StageCheckMeta, StageTemplateMeta } from './stageStrings.ts';

/** One old tick stood for two trades. It still counts for both. */
const OLD_TICKS: Readonly<Record<string, string>> = {
  'slab-electric': 'conduits',
  'slab-plumbing': 'conduits',
};

export function isTicked(done: readonly string[], id: string): boolean {
  return done.includes(id) || done.includes(OLD_TICKS[id] ?? id);
}

export function toggleTick(done: readonly string[], id: string): string[] {
  if (!isTicked(done, id)) return [...done, id];
  const old = OLD_TICKS[id];
  if (!old || !done.includes(old)) return done.filter((item) => item !== id);
  // The other trade keeps its half of the old tick.
  const others = Object.keys(OLD_TICKS).filter((key) => OLD_TICKS[key] === old && key !== id);
  const rest = done.filter((item) => item !== id && item !== old);
  return [...new Set([...rest, ...others])];
}

/** Checks to show and to count. A finished stage is not asked for checks that came after it. */
export function stageChecks(
  stage: Pick<SiteStage, 'status' | 'checksDone'>,
  template: Pick<StageTemplateMeta, 'checks'> | undefined,
): readonly StageCheckMeta[] {
  const checks = template?.checks ?? [];
  if (stage.status !== 'done') return checks;
  return checks.filter((check) => !check.added || isTicked(stage.checksDone, check.id));
}

/** True for plans made with the wiring stage, which also use the newer order between trades. */
export function hasTradePlan(stages: readonly Pick<SiteStage, 'templateId'>[]): boolean {
  return stages.some((stage) => stage.templateId === 'wiring');
}
