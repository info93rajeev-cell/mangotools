import type { BiText, SiteLanguage } from './siteStrings.ts';
import { STAGE_CATALOG_EARLY } from './stageCatalogEarly.ts';
import { STAGE_CATALOG_FINISH } from './stageCatalogFinish.ts';
import { STAGE_CATALOG_LATE } from './stageCatalogLate.ts';
import { STAGE_CATALOG_STRUCTURE } from './stageCatalogStructure.ts';

export type StagePhaseId =
  | 'prepare'
  | 'foundation'
  | 'structure'
  | 'walls'
  | 'finishing'
  | 'handover';

export interface StagePhaseMeta {
  readonly id: StagePhaseId;
  readonly hi: string;
  readonly en: string;
  readonly budgetSharePercent: number;
}

/** Heading a check stands under when two trades share a stage. */
export type StageCheckGroup = 'electric' | 'water' | 'cover';

export interface StageCheckMeta {
  readonly id: string;
  readonly group?: StageCheckGroup;
  /** Came later. A stage finished before it stays finished. */
  readonly added?: true;
  readonly hi: string;
  readonly en: string;
}

export interface StageTemplateMeta {
  readonly id: string;
  readonly phase: StagePhaseId;
  readonly each: 'once' | 'floor';
  readonly days: number;
  readonly hold?: boolean;
  /** The hold came later, so a stage finished without an engineer's name stays finished. */
  readonly holdAdded?: true;
  /** Only in plans made with the wiring stage. Older plans keep the stages they have. */
  readonly tradePlan?: true;
  readonly hi: string;
  readonly en: string;
  readonly checks: readonly StageCheckMeta[];
}

export const STAGE_PHASES: readonly StagePhaseMeta[] = [
  { id: 'prepare', hi: 'तैयारी', en: 'Preparation', budgetSharePercent: 0 },
  { id: 'foundation', hi: 'नींव', en: 'Foundation', budgetSharePercent: 15 },
  { id: 'structure', hi: 'ढाँचा और छत', en: 'Structure and roof', budgetSharePercent: 25 },
  { id: 'walls', hi: 'दीवार और प्लास्टर', en: 'Walls and plaster', budgetSharePercent: 20 },
  { id: 'finishing', hi: 'फिनिशिंग', en: 'Finishing', budgetSharePercent: 40 },
  { id: 'handover', hi: 'गृह प्रवेश', en: 'Handover', budgetSharePercent: 0 },
];

export const STAGE_TEMPLATES: readonly StageTemplateMeta[] = [
  ...STAGE_CATALOG_EARLY,
  ...STAGE_CATALOG_STRUCTURE,
  ...STAGE_CATALOG_LATE,
  ...STAGE_CATALOG_FINISH,
];

export function stageTemplateById(id: string): StageTemplateMeta | undefined {
  return STAGE_TEMPLATES.find((stage) => stage.id === id);
}

export function stagePhaseById(id: StagePhaseId): StagePhaseMeta | undefined {
  return STAGE_PHASES.find((phase) => phase.id === id);
}

export function floorLabel(floor: number | undefined, lang: SiteLanguage): string {
  if (floor === undefined) return '';
  const text: BiText =
    floor === 0
      ? { hi: 'भूतल (G)', en: 'Ground floor (G)' }
      : { hi: `मंज़िल ${floor} (G+${floor})`, en: `Floor ${floor} (G+${floor})` };
  return text[lang];
}
