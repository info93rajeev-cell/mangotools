import type { SiteManagement } from '@mangotools/runtime';
import type { BiText } from './siteStrings.ts';
import { ENGINEER_STAGES_CORE } from './stageCatalogEngineerCore.ts';
import { ENGINEER_STAGES_LATE } from './stageCatalogEngineerLate.ts';
import { ENGINEER_STAGES_TRADES } from './stageCatalogEngineerTrades.ts';
import { type StageTemplateMeta, stageTemplateById } from './stageStrings.ts';

/** Technical wording for the engineer view. Check ids stay the same, so ticks are shared. */
export interface EngineerStageText {
  readonly title: BiText;
  /** Codes to look up. The signed drawing and specification always decide the values. */
  readonly refs: string;
  readonly checks: Readonly<Record<string, BiText>>;
}

export type SiteRole = SiteManagement['role'];

const ENGINEER_STAGES = {
  ...ENGINEER_STAGES_CORE,
  ...ENGINEER_STAGES_LATE,
  ...ENGINEER_STAGES_TRADES,
};

/** Plain words for the owner, technical words for the engineer. */
export function stageTemplateFor(id: string, role?: SiteRole): StageTemplateMeta | undefined {
  const plain = stageTemplateById(id);
  const tech = role === 'engineer' ? ENGINEER_STAGES[id] : undefined;
  if (!plain || !tech) return plain;
  return {
    ...plain,
    ...tech.title,
    checks: plain.checks.map((check) => ({ ...check, ...tech.checks[check.id] })),
  };
}

export function stageReferences(id: string, role?: SiteRole): string | undefined {
  return role === 'engineer' ? ENGINEER_STAGES[id]?.refs : undefined;
}
