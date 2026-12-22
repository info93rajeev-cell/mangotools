import { defineOperation, err, ok } from '@mangotools/core';
import { z } from 'zod';
import {
  BUILD_PART_STEPS,
  type Guard,
  type GuardInput,
  guardInput,
  guardOutput,
  type Part,
} from './schema.ts';

type Check = 'slab-deshuttered' | 'conduit-and-boxes' | 'pressure-test';
type Evidence = Map<Check, Map<number, Map<string, boolean>>>;
const required = {
  masonry: ['slab-deshuttered'],
  plaster: ['conduit-and-boxes', 'pressure-test'],
  tile: ['pressure-test'],
} as const;

function record(evidence: Evidence, part: Part, check: Check, done: boolean) {
  const levels = evidence.get(check) ?? new Map<number, Map<string, boolean>>();
  evidence.set(check, levels);
  const rooms = levels.get(part.level) ?? new Map<string, boolean>();
  levels.set(part.level, rooms);
  // An unlocated prerequisite cannot clear a room. If pending it could affect any room.
  for (const id of part.roomIds.length ? part.roomIds : [''])
    rooms.set(id, done && rooms.get(id) !== false);
}

function indexPart(evidence: Evidence, part: Part) {
  const steps: readonly string[] = BUILD_PART_STEPS[part.kind];
  if (part.kind === 'slab')
    record(evidence, part, 'slab-deshuttered', part.stepsDone === steps.length);
  if (steps.includes('conduit'))
    record(evidence, part, 'conduit-and-boxes', part.stepsDone > steps.indexOf('conduit'));
  if (steps.includes('pressure-test'))
    record(evidence, part, 'pressure-test', part.stepsDone > steps.indexOf('pressure-test'));
}

function satisfied(evidence: Evidence, part: Part, check: Check) {
  const rooms = evidence.get(check)?.get(part.level);
  return (
    part.roomIds.length > 0 &&
    rooms?.get('') !== false &&
    part.roomIds.every((room) => rooms?.get(room) === true)
  );
}

function next(part: Part, evidence: Evidence) {
  const nextStep = BUILD_PART_STEPS[part.kind][part.stepsDone] ?? null;
  const openGuards: Guard[] = [];
  // Part counts cannot prove the wait dates or permissions checked by the site schedule.
  if (nextStep === 'deshuttered') openGuards.push({ code: 'prop-removal', canOverride: false });
  if (nextStep === 'masonry' || nextStep === 'plaster' || nextStep === 'tile') {
    for (const code of required[nextStep]) {
      if (!satisfied(evidence, part, code)) openGuards.push({ code, canOverride: true });
    }
  }
  return { id: part.id, nextStep, openGuards };
}

function calculate({ parts }: GuardInput) {
  const ids = new Set<string>();
  const evidence: Evidence = new Map();
  for (const [i, part] of parts.entries()) {
    if (ids.has(part.id)) return err('ESTIMATE_DUPLICATE_ID', { path: `parts.${i}.id` });
    if (part.stepsDone > BUILD_PART_STEPS[part.kind].length)
      return err('ESTIMATE_PART_STEP_RANGE', { path: `parts.${i}.stepsDone` });
    ids.add(part.id);
    indexPart(evidence, part);
  }
  const results = parts.map((part) => next(part, evidence));
  const working = results.map((row, i) => ({
    ref: `parts.${i}.nextStep`,
    formulaKey: 'partGuards.next',
    variables: { stepsDone: String(parts[i].stepsDone), openGuards: String(row.openGuards.length) },
    result: row.nextStep ?? 'complete',
  }));
  return ok({ parts: results, working });
}

export const sitePartGuards = defineOperation({
  id: 'estimate.site.part-guards',
  major: 1,
  title: 'Next work on each part',
  summary: 'List the next step and any checks still needed in the rooms it serves.',
  input: guardInput,
  params: z.strictObject({}),
  output: guardOutput,
  errors: ['ESTIMATE_DUPLICATE_ID', 'ESTIMATE_PART_STEP_RANGE'],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: calculate,
});
