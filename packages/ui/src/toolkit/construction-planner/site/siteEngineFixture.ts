import type { SiteManagement } from '@mangotools/runtime';
import { expandPredecessorEdges, type SiteStageRecord } from './stageDependencies.ts';
import { type StagePhaseId, stageTemplateById } from './stageStrings.ts';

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
  working?: Array<{
    ref: string;
    formulaKey: string;
    variables: Record<string, string>;
    result: string;
  }>;
}

export interface SiteLedgerWorkerSummary {
  workerId: string;
  present: number;
  half: number;
  absent: number;
  overtimeHours: string;
  earned: string;
  paid: string;
  balance: string;
  balanceToDate: string;
}

export interface SiteLedgerStockItem {
  material: string;
  unit: string;
  received: string;
  used: string;
  returned: string;
  wasted: string;
  inHand: string;
}

export interface SiteLedgerUnpricedOvertime {
  workerId: string;
  name: string;
  date: string;
  path: string;
}

export interface SiteLedgerOutput {
  workers: SiteLedgerWorkerSummary[];
  stock: SiteLedgerStockItem[];
  unpricedOvertime: SiteLedgerUnpricedOvertime[];
  labour: string;
  material: string;
  expense: string;
  totalCost: string;
  cashPaid: string;
  payable: string;
  budgetRemaining: string | null;
  budgetUsedPercent: string | null;
  warnings: string[];
}

interface ScheduleNode {
  stage: SiteStageRecord;
  days: number;
  edges: Array<{ id: string; wait: number }>;
  item: SiteScheduleItem;
}

function buildScheduleNode(stage: SiteStageRecord, storeys: number): ScheduleNode {
  const meta = stageTemplateById(stage.templateId);
  const days = stage.durationDays ?? meta?.days ?? 5;
  const edges = expandPredecessorEdges(stage, storeys, stage.waitDays);
  return {
    stage,
    days,
    edges,
    item: {
      id: stage.id,
      templateId: stage.templateId,
      ...(stage.floor !== undefined ? { floor: stage.floor } : {}),
      phase: meta?.phase ?? 'prepare',
      hold: meta?.hold === true,
      baselineStart: 0,
      baselineFinish: days,
      forecastStart: 0,
      forecastFinish: days,
      waitingFor: [],
      critical: false,
    },
  };
}

function computeNodeSpans(
  node: ScheduleNode,
  byId: Map<string, ScheduleNode>,
  actuals: Record<string, { startDay?: number; finishDay?: number }>,
  todayDay: number,
): void {
  const { item, days, edges } = node;
  let baselineStart = 0;
  let ready = 0;
  const waitingFor: string[] = [];
  for (const edge of edges) {
    const parent = byId.get(edge.id)?.item;
    if (!parent) continue;
    baselineStart = Math.max(baselineStart, parent.baselineFinish + edge.wait);
    ready = Math.max(ready, parent.forecastFinish + edge.wait);
    const parentDone = actuals[edge.id]?.finishDay;
    if (parentDone === undefined || parentDone + edge.wait > todayDay) {
      waitingFor.push(edge.id);
    }
  }
  const actual = actuals[item.id];
  item.baselineStart = baselineStart;
  item.baselineFinish = baselineStart + days;
  item.waitingFor =
    actual?.startDay !== undefined || actual?.finishDay !== undefined ? [] : waitingFor;
  item.forecastStart =
    actual?.startDay ??
    (actual?.finishDay === undefined
      ? Math.max(todayDay, ready)
      : Math.min(ready, actual.finishDay));
  item.forecastFinish = actual?.finishDay ?? Math.max(todayDay, item.forecastStart + days);
}

function markCriticalNodes(
  nodes: ScheduleNode[],
  totalForecast: number,
  actuals: Record<string, { startDay?: number; finishDay?: number }>,
): void {
  const latest = new Map<string, number>();
  for (const node of [...nodes].reverse()) {
    const limit = latest.get(node.item.id) ?? totalForecast;
    node.item.critical = limit === node.item.forecastFinish;
    const actual = actuals[node.item.id];
    if (actual?.startDay !== undefined || actual?.finishDay !== undefined) continue;
    const start = limit - (node.item.forecastFinish - node.item.forecastStart);
    for (const edge of node.edges) {
      latest.set(edge.id, Math.min(latest.get(edge.id) ?? totalForecast, start - edge.wait));
    }
  }
}

function topologicalNodes(nodes: ScheduleNode[], byId: Map<string, ScheduleNode>): ScheduleNode[] {
  const visited = new Set<string>();
  const ordered: ScheduleNode[] = [];
  const visit = (node: ScheduleNode) => {
    if (visited.has(node.item.id)) return;
    visited.add(node.item.id);
    for (const edge of node.edges) {
      const parent = byId.get(edge.id);
      if (parent) visit(parent);
    }
    ordered.push(node);
  };
  for (const node of nodes) visit(node);
  return ordered;
}

export function buildScheduleFixture(
  storeys: number,
  stages: SiteStageRecord[],
  actuals: Record<string, { startDay?: number; finishDay?: number }> = {},
  todayDay = 0,
): SiteScheduleOutput {
  const nodes = stages.map((stage) => buildScheduleNode(stage, storeys));
  const byId = new Map(nodes.map((node) => [node.item.id, node]));
  const ordered = topologicalNodes(nodes, byId);
  for (const node of ordered) {
    computeNodeSpans(node, byId, actuals, todayDay);
  }
  const items = nodes.map((node) => node.item);
  const baselineTotalDays = Math.max(0, ...items.map((item) => item.baselineFinish));
  const forecastTotalDays = Math.max(0, ...items.map((item) => item.forecastFinish));
  markCriticalNodes(ordered, forecastTotalDays, actuals);
  return {
    items,
    baselineTotalDays,
    forecastTotalDays,
    delayDays: Math.max(0, forecastTotalDays - baselineTotalDays),
  };
}

export function buildLedgerFixture(site: SiteManagement): SiteLedgerOutput {
  const budget = site.plan?.totalBudget ?? null;
  return {
    workers: site.workers.map((worker) => ({
      workerId: worker.id,
      present: 0,
      half: 0,
      absent: 0,
      overtimeHours: '0',
      earned: '0.00',
      paid: '0.00',
      balance: '0.00',
      balanceToDate: '0.00',
    })),
    stock: [],
    unpricedOvertime: [],
    labour: '0.00',
    material: '0.00',
    expense: '0.00',
    totalCost: '0.00',
    cashPaid: '0.00',
    payable: '0.00',
    budgetRemaining: budget,
    budgetUsedPercent: budget ? '0.00' : null,
    warnings: [],
  };
}
