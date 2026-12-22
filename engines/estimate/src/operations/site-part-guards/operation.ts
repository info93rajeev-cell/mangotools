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

type Note = {
  code: 'not-recorded';
  check: 'pressure-test' | 'conduit-and-boxes';
  roomIds: string[];
};
function roomChecks(
  part: Part,
  evidence: Evidence,
  step: keyof typeof required,
  openGuards: Guard[],
  notes: Note[],
) {
  for (const code of required[step]) {
    const rooms = evidence.get(code)?.get(part.level);
    if (!rooms && code !== 'slab-deshuttered') {
      notes.push({ code: 'not-recorded', check: code, roomIds: part.roomIds });
      continue;
    }
    const missing = part.roomIds.filter((room) => !rooms?.has(room));
    if (code !== 'slab-deshuttered' && missing.length)
      notes.push({ code: 'not-recorded', check: code, roomIds: missing });
    const pending = part.roomIds.some((room) => rooms?.get(room) === false);
    if (
      !part.roomIds.length ||
      rooms?.get('') === false ||
      pending ||
      (code === 'slab-deshuttered' && missing.length > 0)
    ) {
      openGuards.push({ code, canOverride: true });
    }
  }
}

interface Site {
  evidence: Evidence;
  columns: Map<number, boolean>;
  finished: Set<number>;
}
function next(part: Part, { evidence, columns, finished }: Site) {
  const nextStep = BUILD_PART_STEPS[part.kind][part.stepsDone] ?? null;
  const openGuards: Guard[] = [];
  const notes: Note[] = [];
  if (nextStep === 'deshuttered' && !finished.has(part.level))
    openGuards.push({ code: 'prop-removal', canOverride: false });
  if (nextStep === 'masonry' || nextStep === 'plaster' || nextStep === 'tile')
    roomChecks(part, evidence, nextStep, openGuards, notes);
  // The level names the storey containing the supporting columns and its overhead frame.
  if (
    (part.kind === 'beam' || part.kind === 'slab') &&
    part.stepsDone <= BUILD_PART_STEPS[part.kind].indexOf('cast') &&
    !columns.get(part.level)
  )
    openGuards.push({ code: 'columns-cast', canOverride: true });
  return { id: part.id, nextStep, openGuards, ...(notes.length && { notes }) };
}

function calculate({ parts, finishedPropRemovalLevels }: GuardInput) {
  const columns = new Map<number, boolean>();
  const finished = new Set(finishedPropRemovalLevels);
  const ids = new Set<string>();
  const evidence: Evidence = new Map();
  for (const [i, part] of parts.entries()) {
    if (ids.has(part.id)) return err('ESTIMATE_DUPLICATE_ID', { path: `parts.${i}.id` });
    if (part.stepsDone > BUILD_PART_STEPS[part.kind].length)
      return err('ESTIMATE_PART_STEP_RANGE', { path: `parts.${i}.stepsDone` });
    ids.add(part.id);
    indexPart(evidence, part);
    if (part.kind === 'column')
      columns.set(part.level, part.stepsDone >= 2 && columns.get(part.level) !== false);
  }
  const results = parts.map((part) => next(part, { evidence, columns, finished }));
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
