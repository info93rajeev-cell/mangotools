import {
  defineOperation,
  err,
  type OpWarning,
  ok,
  type WorkingStep,
  warning,
} from '@mangotools/core';
import { z } from 'zod';
import { emptyTotals, includeMember, percent, progress } from './quantities.ts';
import {
  memberProgressInput,
  memberProgressOutput,
  type ProgressInput,
  type ProgressOutput,
  type Totals,
} from './schema.ts';

function collectDone({ members, done }: ProgressInput) {
  const entries = new Map<string, { count: number; done: number; warned: boolean }>();
  let count = 0;
  for (const [i, member] of members.entries()) {
    if (entries.has(member.memberId))
      return err('ESTIMATE_DUPLICATE_ID', { path: `members.${i}.memberId` });
    count += member.count;
    if (!Number.isSafeInteger(count))
      return err('ESTIMATE_PROGRESS_COUNT_LIMIT', { path: `members.${i}.count` });
    entries.set(member.memberId, { count: member.count, done: 0, warned: false });
  }
  const warnings: OpWarning[] = [];
  for (const [i, row] of done.entries()) {
    const member = entries.get(row.memberId);
    if (!member) return err('ESTIMATE_UNKNOWN_MEMBER', { path: `done.${i}.memberId` });
    const available = member.count - member.done;
    if (row.count > available && !member.warned) {
      warnings.push(warning('ESTIMATE_EXCESS_PROGRESS', { path: `done.${i}.count` }));
      member.warned = true;
    }
    member.done += Math.min(available, row.count);
  }
  return ok(entries, warnings);
}

function summarize(members: ProgressOutput['members']) {
  const groups = new Map<string, Totals>();
  const overall = emptyTotals();
  for (const member of members) {
    const stage = groups.get(member.stageId) ?? emptyTotals();
    includeMember(stage, member);
    groups.set(member.stageId, stage);
    includeMember(overall, member);
  }
  overall.percent = percent(overall.done, overall.count);
  const stages = Array.from(groups, ([stageId, total]) => ({
    ...total,
    stageId,
    percent: percent(total.done, total.count),
  }));
  return { stages, overall };
}

function calculate(input: ProgressInput) {
  const collected = collectDone(input);
  if (!collected.ok) return collected;
  const working: WorkingStep[] = [];
  const members = input.members.map((member, i) => {
    const row = progress(member, collected.value.get(member.memberId)?.done ?? 0);
    const pieces = { done: String(row.done), count: String(row.count) };
    working.push(
      {
        ref: `members.${i}.concreteDoneM3`,
        formulaKey: 'memberProgress.share',
        variables: { ...pieces, total: member.concreteM3 },
        result: row.concreteDoneM3,
      },
      {
        ref: `members.${i}.steelDoneKg`,
        formulaKey: 'memberProgress.share',
        variables: { ...pieces, total: member.steelKg },
        result: row.steelDoneKg,
      },
    );
    return row;
  });
  const { stages, overall } = summarize(members);
  working.push({
    ref: 'overall.percent',
    formulaKey: 'memberProgress.percent',
    variables: { done: String(overall.done), count: String(overall.count) },
    result: overall.percent,
  });
  return ok({ members, stages, overall, working }, collected.warnings);
}

export const siteMemberProgress = defineOperation({
  id: 'estimate.site.member-progress',
  major: 1,
  title: 'Member progress',
  summary: 'Track completed pieces and remaining concrete and steel by member, stage and project.',
  input: memberProgressInput,
  params: z.strictObject({}),
  output: memberProgressOutput,
  errors: ['ESTIMATE_DUPLICATE_ID', 'ESTIMATE_UNKNOWN_MEMBER', 'ESTIMATE_PROGRESS_COUNT_LIMIT'],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: calculate,
});
