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
import { type Hold, type Note, OUTSIDE_KINDS, tradeChecks } from './trade-checks.ts';

type Check = 'slab-deshuttered' | 'conduit-and-boxes' | 'pressure-test';
/** Per check, level and room: the parts still pending. An empty list means recorded and done. */
type Evidence = Map<Check, Map<number, Map<string, string[]>>>;
/** The base and the tile both cover pipes, so the test comes before either. */
function checksBefore(part: Part, step: string | null): Check[] {
  if (step === 'masonry') return ['slab-deshuttered'];
  if (step === 'plaster') return ['conduit-and-boxes', 'pressure-test'];
  return part.kind === 'floor' && step !== null ? ['pressure-test'] : [];
}

function record(evidence: Evidence, part: Part, check: Check, done: boolean) {
  const levels = evidence.get(check) ?? new Map<number, Map<string, string[]>>();
  evidence.set(check, levels);
  const rooms = levels.get(part.level) ?? new Map<string, string[]>();
  levels.set(part.level, rooms);
  // An unlocated prerequisite cannot clear a room. If pending it could affect any room.
  for (const id of part.roomIds.length ? part.roomIds : ['']) {
    const pending = rooms.get(id) ?? [];
    if (!done) pending.push(part.id);
    rooms.set(id, pending);
  }
}

function indexPart(evidence: Evidence, part: Part) {
  if (OUTSIDE_KINDS.has(part.kind)) return;
  const steps: readonly string[] = BUILD_PART_STEPS[part.kind];
  if (part.kind === 'slab')
    record(evidence, part, 'slab-deshuttered', part.stepsDone === steps.length);
  if (steps.includes('conduit'))
    record(evidence, part, 'conduit-and-boxes', part.stepsDone > steps.indexOf('conduit'));
  if (steps.includes('pressure-test'))
    record(evidence, part, 'pressure-test', part.stepsDone > steps.indexOf('pressure-test'));
}

/** Work in no known room waits for every pending part on its level. */
function pendingFor(part: Part, rooms: Map<string, string[]>): string[] {
  const lists = part.roomIds.length
    ? [...part.roomIds, ''].map((room) => rooms.get(room) ?? [])
    : [...rooms.values()];
  return [...new Set(lists.flat())];
}

interface CheckResult {
  open?: Hold;
  note?: Note;
}
function roomCheck(part: Part, evidence: Evidence, code: Check): CheckResult {
  const rooms = evidence.get(code)?.get(part.level) ?? new Map<string, string[]>();
  const missing = part.roomIds.filter((room) => !rooms.has(room));
  const pending = pendingFor(part, rooms);
  const unplaced = part.roomIds.length === 0;
  // With no slab recorded on the level there is nothing to wait for, only something to ask.
  if (code === 'slab-deshuttered' && rooms.size)
    return unplaced || pending.length || missing.length ? { open: { code, pending } } : {};
  const absent = missing.length > 0 || rooms.size === 0;
  return {
    ...(absent && { note: { code: 'not-recorded', check: code, roomIds: missing } }),
    ...((pending.length || (unplaced && rooms.size)) && { open: { code, pending } }),
  };
}

/** A slab or a week of curing cannot be argued with, whoever signs. */
const NO_OVERRIDE: ReadonlySet<Guard['code']> = new Set(['prop-removal', 'curing-days']);

interface Site {
  input: GuardInput;
  evidence: Evidence;
  columns: Map<number, string[]>;
  finished: Set<number>;
}
// The level names the storey containing the supporting columns and its overhead frame.
function columnCheck(part: Part, columns: Site['columns'], open: Hold[], notes: Note[]) {
  if (part.kind !== 'beam' && part.kind !== 'slab') return;
  if (part.stepsDone > BUILD_PART_STEPS[part.kind].indexOf('cast')) return;
  const pending = columns.get(part.level);
  // A load-bearing house has no columns, so their absence is a question and not a stop.
  if (!pending) notes.push({ code: 'not-recorded', check: 'columns-cast', roomIds: [] });
  else if (pending.length) open.push({ code: 'columns-cast', pending });
}

/** IS 456 cl. 13.5: ordinary cement is cured for at least 7 days, blended cement for longer. */
const MIN_CURING_DAYS = 7;
const DAY_MS = 86_400_000;

/** Nobody can look at the bars after the pour, and nobody can cure for a week in one day. */
function pourChecks(part: Part, step: string | null, input: GuardInput): Hold[] {
  const same = (pour: { kind: string; level: number }) =>
    pour.kind === part.kind && (part.kind === 'footing' || pour.level === part.level);
  if (step === 'cast' && input.uninspectedPours?.some(same))
    return [{ code: 'steel-inspection', pending: [] }];
  if (step !== 'cured' || !part.lastStepOn || !input.today) return [];
  const days = (Date.parse(input.today) - Date.parse(part.lastStepOn)) / DAY_MS;
  return days < MIN_CURING_DAYS ? [{ code: 'curing-days', pending: [] }] : [];
}

/** In a house without columns the slab rests on the walls of its storey. */
function wallCheck(part: Part, step: string | null, input: GuardInput): Hold[] {
  if (!input.wallsCarrySlab || part.kind !== 'slab' || step !== 'cast') return [];
  const pending = input.parts
    .filter((p) => p.kind === 'wall' && p.level === part.level && p.stepsDone < 1)
    .map((p) => p.id);
  return pending.length ? [{ code: 'walls-built', pending }] : [];
}

function next(part: Part, { evidence, columns, finished, input }: Site) {
  const nextStep = BUILD_PART_STEPS[part.kind][part.stepsDone] ?? null;
  const trade = tradeChecks(part, nextStep, input);
  const open = [
    ...pourChecks(part, nextStep, input),
    ...wallCheck(part, nextStep, input),
    ...trade.open,
  ];
  const notes: Note[] = [...trade.notes];
  if (nextStep === 'deshuttered' && !finished.has(part.level))
    open.push({ code: 'prop-removal', pending: [] });
  for (const code of checksBefore(part, nextStep)) {
    if (input.wallsCarrySlab && code === 'slab-deshuttered') continue;
    const result = roomCheck(part, evidence, code);
    if (result.open) open.push(result.open);
    if (result.note) notes.push(result.note);
  }
  if (!input.wallsCarrySlab) columnCheck(part, columns, open, notes);
  const openGuards = open.map(({ code }) => ({ code, canOverride: !NO_OVERRIDE.has(code) }));
  const row = { id: part.id, nextStep, openGuards, ...(notes.length && { notes }) };
  const heldUpBy = open
    .filter(({ pending }) => pending.length)
    .map(({ code, pending }) => ({ id: part.id, code, partIds: pending.slice(0, 50) }));
  return { row, heldUpBy };
}

function calculate(input: GuardInput) {
  const { parts, finishedPropRemovalLevels } = input;
  const columns: Site['columns'] = new Map();
  const finished = new Set(finishedPropRemovalLevels);
  const ids = new Set<string>();
  const evidence: Evidence = new Map();
  for (const [i, part] of parts.entries()) {
    if (ids.has(part.id)) return err('ESTIMATE_DUPLICATE_ID', { path: `parts.${i}.id` });
    if (part.stepsDone > BUILD_PART_STEPS[part.kind].length)
      return err('ESTIMATE_PART_STEP_RANGE', { path: `parts.${i}.stepsDone` });
    ids.add(part.id);
    indexPart(evidence, part);
    if (part.kind === 'column') {
      const pending = columns.get(part.level) ?? [];
      if (part.stepsDone < 2) pending.push(part.id);
      columns.set(part.level, pending);
    }
  }
  const answers = parts.map((part) => next(part, { evidence, columns, finished, input }));
  const results = answers.map(({ row }) => row);
  const working = results.map((row, i) => ({
    ref: `parts.${i}.nextStep`,
    formulaKey: 'partGuards.next',
    variables: { stepsDone: String(parts[i].stepsDone), openGuards: String(row.openGuards.length) },
    result: row.nextStep ?? 'complete',
  }));
  return ok({ parts: results, heldUpBy: answers.flatMap((a) => a.heldUpBy), working });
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
