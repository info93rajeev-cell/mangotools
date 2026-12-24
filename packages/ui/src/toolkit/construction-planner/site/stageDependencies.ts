import type { SiteStage } from '@mangotools/runtime';
import type { SiteLanguage } from './siteStrings.ts';
import { type SiteRole, stageTemplateFor } from './stageCatalogEngineer.ts';
import { floorLabel } from './stageStrings.ts';

export type SiteStageRecord = SiteStage & { waitDays?: number };

export interface StageDependencyRule {
  readonly stage: string;
  readonly at: 'once' | 'same' | 'below' | 'above' | 'all' | 'top';
  readonly wait: number;
  /** Counts only in a plan made with the wiring stage. */
  readonly tradePlan?: true;
}

export const STAGE_DEPENDENCIES: Readonly<Record<string, readonly StageDependencyRule[]>> = {
  design: [],
  approvals: [{ stage: 'design', at: 'once', wait: 0 }],
  'site-setup': [{ stage: 'approvals', at: 'once', wait: 0 }],
  layout: [{ stage: 'site-setup', at: 'once', wait: 0 }],
  excavation: [{ stage: 'layout', at: 'once', wait: 0 }],
  pcc: [{ stage: 'excavation', at: 'once', wait: 0 }],
  footing: [{ stage: 'pcc', at: 'once', wait: 1 }],
  plinth: [{ stage: 'footing', at: 'once', wait: 2 }],
  backfill: [{ stage: 'plinth', at: 'once', wait: 3 }],
  columns: [
    { stage: 'backfill', at: 'once', wait: 0 },
    { stage: 'slab-concrete', at: 'below', wait: 3 },
  ],
  'slab-steel': [{ stage: 'columns', at: 'same', wait: 1 }],
  'slab-concrete': [{ stage: 'slab-steel', at: 'same', wait: 0 }],
  // Props of the slab above stand on this slab, so it stays propped until that one is strong too.
  'prop-removal': [
    { stage: 'slab-concrete', at: 'same', wait: 14 },
    { stage: 'slab-concrete', at: 'above', wait: 14 },
  ],
  brickwork: [{ stage: 'prop-removal', at: 'same', wait: 0 }],
  services: [{ stage: 'brickwork', at: 'same', wait: 3 }],
  'inside-plaster': [{ stage: 'services', at: 'same', wait: 0 }],
  'outside-plaster': [{ stage: 'brickwork', at: 'all', wait: 7 }],
  'roof-waterproofing': [
    { stage: 'prop-removal', at: 'top', wait: 0 },
    { stage: 'brickwork', at: 'top', wait: 0, tradePlan: true },
  ],
  'wet-waterproofing': [{ stage: 'inside-plaster', at: 'same', wait: 3 }],
  wiring: [{ stage: 'inside-plaster', at: 'same', wait: 7 }],
  flooring: [{ stage: 'wet-waterproofing', at: 'same', wait: 3 }],
  'doors-windows': [{ stage: 'flooring', at: 'same', wait: 2 }],
  'inside-paint': [
    { stage: 'doors-windows', at: 'same', wait: 0 },
    { stage: 'inside-plaster', at: 'same', wait: 21 },
    { stage: 'wiring', at: 'same', wait: 0, tradePlan: true },
  ],
  'outside-paint': [{ stage: 'outside-plaster', at: 'once', wait: 21 }],
  fittings: [
    { stage: 'inside-paint', at: 'same', wait: 0 },
    { stage: 'outside-works', at: 'once', wait: 0, tradePlan: true },
  ],
  'outside-works': [{ stage: 'outside-plaster', at: 'once', wait: 0 }],
  'final-handover': [
    { stage: 'fittings', at: 'all', wait: 0 },
    { stage: 'roof-waterproofing', at: 'once', wait: 0 },
    { stage: 'outside-paint', at: 'once', wait: 0 },
    { stage: 'outside-works', at: 'once', wait: 0 },
  ],
};

function expandRuleIds(
  rule: StageDependencyRule,
  floor: number | undefined,
  storeys: number,
): string[] {
  if (rule.at === 'once') return [rule.stage];
  if (rule.at === 'same') return [`${rule.stage}@${floor ?? 0}`];
  if (rule.at === 'below') {
    if ((floor ?? 0) <= 0) return [];
    return [`${rule.stage}@${(floor ?? 1) - 1}`];
  }
  if (rule.at === 'above') {
    const above = (floor ?? 0) + 1;
    return above < storeys ? [`${rule.stage}@${above}`] : [];
  }
  if (rule.at === 'top') return [`${rule.stage}@${Math.max(0, storeys - 1)}`];
  return Array.from({ length: storeys }, (_, idx) => `${rule.stage}@${idx}`);
}

export function expandPredecessorEdges(
  stage: Pick<SiteStage, 'templateId' | 'floor'>,
  storeys: number,
  waitOverride?: number,
  tradePlan = false,
): Array<{ id: string; wait: number }> {
  const rules = (STAGE_DEPENDENCIES[stage.templateId] ?? []).filter(
    (rule) => tradePlan || !rule.tradePlan,
  );
  const edges: Array<{ id: string; wait: number }> = [];
  for (const rule of rules) {
    const wait = waitOverride ?? rule.wait;
    for (const id of expandRuleIds(rule, stage.floor, storeys)) {
      edges.push({ id, wait });
    }
  }
  return edges;
}

export function defaultWaitDays(templateId: string): number {
  const rules = STAGE_DEPENDENCIES[templateId] ?? [];
  return rules.reduce((max, rule) => Math.max(max, rule.wait), 0);
}

export function stageFullName(stage: SiteStage, lang: SiteLanguage, role?: SiteRole): string {
  const tpl = stageTemplateFor(stage.templateId, role);
  const name = stage.customName ?? (tpl ? tpl[lang] : stage.templateId);
  const floor = floorLabel(stage.floor, lang);
  return floor ? `${name} · ${floor}` : name;
}
