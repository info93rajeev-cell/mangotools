import { defineOperation, err, ok } from '@mangotools/core';
import { z } from 'zod';
import { expand, keepPropsForSlabAbove, type Node, ordered } from './graph.ts';
import { type ScheduleInput, scheduleInput, scheduleOutput } from './schema.ts';

// Per-item replacement, applied before both forward passes and the reverse slack pass.
function replaceWaits(input: ScheduleInput, nodes: Map<string, Node>) {
  for (const [id, wait] of Object.entries(input.waitOverrides ?? {})) {
    const node = nodes.get(id);
    if (!node) return err('ESTIMATE_UNKNOWN_STAGE', { path: `waitOverrides.${id}` });
    for (const edge of node.edges) edge.wait = wait;
  }
  return ok(true);
}

function validate(input: ScheduleInput, nodes: Map<string, Node>) {
  for (const [id, days] of Object.entries(input.overrides ?? {})) {
    const node = nodes.get(id);
    if (!node) return err('ESTIMATE_UNKNOWN_STAGE', { path: `overrides.${id}` });
    node.days = days;
  }
  for (const [id, actual] of Object.entries(input.actuals ?? {})) {
    if (!nodes.has(id)) return err('ESTIMATE_UNKNOWN_STAGE', { path: `actuals.${id}` });
    if ((actual.startDay ?? 0) > (actual.finishDay ?? Infinity)) {
      return err('ESTIMATE_STAGE_DATES', { path: `actuals.${id}.finishDay` });
    }
  }
  return replaceWaits(input, nodes);
}

function forward(node: Node, nodes: Map<string, Node>, input: ScheduleInput) {
  const { item, days } = node;
  const today = input.today ?? 0;
  const actual = input.actuals?.[item.id];
  let ready = 0;
  for (const { id, wait } of node.edges) {
    const parent = nodes.get(id)?.item;
    if (!parent) continue;
    item.baselineStart = Math.max(item.baselineStart, parent.baselineFinish + wait);
    ready = Math.max(ready, parent.forecastFinish + wait);
    const done = input.actuals?.[id]?.finishDay;
    if (done === undefined || done + wait > today) item.waitingFor.push(id);
  }
  item.baselineFinish = item.baselineStart + days;
  if (actual?.startDay !== undefined || actual?.finishDay !== undefined) item.waitingFor = [];
  item.forecastStart =
    actual?.startDay ??
    (actual?.finishDay === undefined ? Math.max(today, ready) : Math.min(ready, actual.finishDay));
  item.forecastFinish = actual?.finishDay ?? Math.max(today, item.forecastStart + days);
}

// Propagate latest permissible finishes backwards, including each dependency lag.
// Recorded work has fixed dates and cannot be pushed by an upstream forecast.
function markCritical(sequence: Node[], end: number, input: ScheduleInput) {
  const latest = new Map<string, number>();
  for (const { item, edges } of [...sequence].reverse()) {
    const limit = latest.get(item.id) ?? end;
    item.critical = limit === item.forecastFinish;
    const actual = input.actuals?.[item.id];
    if (actual?.startDay !== undefined || actual?.finishDay !== undefined) continue;
    const start = limit - (item.forecastFinish - item.forecastStart);
    for (const { id, wait } of edges) latest.set(id, Math.min(latest.get(id) ?? end, start - wait));
  }
}

function schedule(input: ScheduleInput) {
  const nodes = expand(input.storeys, input.tradePlan);
  if (input.propsStayForSlabAbove) keepPropsForSlabAbove(nodes, input.storeys);
  const valid = validate(input, nodes);
  if (!valid.ok) return valid;
  const sequence = ordered(nodes);
  for (const node of sequence) {
    forward(node, nodes, input);
    if (
      !Number.isSafeInteger(node.item.baselineFinish) ||
      !Number.isSafeInteger(node.item.forecastFinish)
    ) {
      return err('ESTIMATE_DAY_OVERFLOW', { path: 'overrides' });
    }
  }
  const items = sequence.map((node) => node.item);
  const baselineTotalDays = Math.max(...items.map((i) => i.baselineFinish));
  const forecastTotalDays = Math.max(...items.map((i) => i.forecastFinish));
  markCritical(sequence, forecastTotalDays, input);
  const delayDays = Math.max(0, forecastTotalDays - baselineTotalDays);
  const working = [
    {
      ref: 'delayDays',
      formulaKey: 'siteSchedule.delay',
      variables: {
        baselineTotalDays: String(baselineTotalDays),
        forecastTotalDays: String(forecastTotalDays),
      },
      result: String(delayDays),
    },
  ];
  return ok({ items, baselineTotalDays, forecastTotalDays, delayDays, working });
}

export const siteSchedule = defineOperation({
  id: 'estimate.site.schedule',
  major: 1,
  title: 'Site schedule',
  summary: 'Calculate baseline and forecast days, pending work and critical stages.',
  input: scheduleInput,
  params: z.strictObject({}),
  output: scheduleOutput,
  errors: ['ESTIMATE_UNKNOWN_STAGE', 'ESTIMATE_STAGE_DATES', 'ESTIMATE_DAY_OVERFLOW'],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: schedule,
});
