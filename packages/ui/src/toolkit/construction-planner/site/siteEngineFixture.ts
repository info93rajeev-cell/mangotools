import type { SiteManagement, SiteStage } from '@mangotools/runtime';
import type { StagePhaseId } from './stageStrings.ts';
import { stageTemplateById } from './stageStrings.ts';

export interface SiteScheduleItem {
  id: string;
  templateId: string;
  floor?: number;
  phase: StagePhaseId;
  hold: boolean;
  baselineStart: number;
  baselineFinish: number;
  forecastStart: number;
  forecastFinish: number;
  waitingFor: string[];
  critical: boolean;
}

export interface SiteScheduleOutput {
  items: SiteScheduleItem[];
  baselineTotalDays: number;
  forecastTotalDays: number;
  delayDays: number;
}

export interface SiteLedgerStockItem {
  material: string;
  unit: string;
  inHand: string;
}

export interface SiteLedgerOutput {
  labourEarned: string;
  materialTotal: string;
  expenseTotal: string;
  totalCost: string;
  cashPaid: string;
  payable: string;
  budgetRemaining?: string;
  budgetUsedPercent?: string;
  stock: SiteLedgerStockItem[];
  warnings: string[];
}

type Span = readonly [number, number];

const BASELINE_ONE_STOREY: Readonly<Record<string, Span>> = {
  design: [0, 21],
  approvals: [21, 51],
  'site-setup': [51, 56],
  layout: [56, 58],
  excavation: [58, 63],
  pcc: [63, 65],
  footing: [66, 72],
  plinth: [74, 82],
  backfill: [85, 90],
  'columns@0': [90, 95],
  'slab-steel@0': [96, 106],
  'slab-concrete@0': [106, 107],
  'prop-removal@0': [121, 122],
  'brickwork@0': [122, 134],
  'services@0': [137, 144],
  'inside-plaster@0': [144, 154],
  'outside-plaster': [141, 151],
  'roof-waterproofing': [122, 127],
  'wet-waterproofing@0': [157, 161],
  'flooring@0': [164, 174],
  'doors-windows@0': [176, 181],
  'inside-paint@0': [181, 191],
  'outside-paint': [172, 179],
  'fittings@0': [191, 195],
  'outside-works': [151, 161],
  'final-handover': [195, 200],
};

const BASELINE_TWO_STOREY: Readonly<Record<string, Span>> = {
  ...BASELINE_ONE_STOREY,
  'columns@1': [110, 115],
  'slab-steel@1': [116, 126],
  'slab-concrete@1': [126, 127],
  'prop-removal@1': [141, 142],
  'brickwork@1': [142, 154],
  'services@1': [157, 164],
  'inside-plaster@1': [164, 174],
  'outside-plaster': [161, 171],
  'roof-waterproofing': [142, 147],
  'wet-waterproofing@1': [177, 181],
  'flooring@1': [184, 194],
  'doors-windows@1': [196, 201],
  'inside-paint@1': [201, 211],
  'outside-paint': [192, 199],
  'fittings@1': [211, 215],
  'outside-works': [171, 181],
  'final-handover': [215, 220],
};

function fixtureSpanFor(stage: SiteStage, storeys: number): Span {
  const table = storeys <= 1 ? BASELINE_ONE_STOREY : BASELINE_TWO_STOREY;
  const direct = table[stage.id];
  if (direct) return direct;
  const days = stageTemplateById(stage.templateId)?.days ?? 5;
  return [0, days];
}

export function buildScheduleFixture(storeys: number, stages: SiteStage[]): SiteScheduleOutput {
  const items: SiteScheduleItem[] = stages.map((stage) => {
    const meta = stageTemplateById(stage.templateId);
    const [start, finish] = fixtureSpanFor(stage, storeys);
    return {
      id: stage.id,
      templateId: stage.templateId,
      ...(stage.floor !== undefined ? { floor: stage.floor } : {}),
      phase: meta?.phase ?? 'prepare',
      hold: meta?.hold === true,
      baselineStart: start,
      baselineFinish: finish,
      forecastStart: start,
      forecastFinish: finish,
      waitingFor: [],
      critical: false,
    };
  });
  const baselineTotalDays = storeys === 1 ? 200 : storeys === 2 ? 220 : storeys === 3 ? 240 : 200;
  return {
    items,
    baselineTotalDays,
    forecastTotalDays: baselineTotalDays,
    delayDays: 0,
  };
}

export function buildLedgerFixture(site: SiteManagement): SiteLedgerOutput {
  const budget = site.plan?.totalBudget;
  return {
    labourEarned: '0.00',
    materialTotal: '0.00',
    expenseTotal: '0.00',
    totalCost: '0.00',
    cashPaid: '0.00',
    payable: '0.00',
    ...(budget ? { budgetRemaining: budget, budgetUsedPercent: '0.00' } : {}),
    stock: [],
    warnings: [],
  };
}
