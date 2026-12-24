import {
  BUILD_PART_STEPS,
  type Guard,
  type GuardInput,
  type GuardOutput,
  type Part,
} from './schema.ts';

export interface Hold {
  code: Guard['code'];
  pending: string[];
}
export type Note = NonNullable<GuardOutput['parts'][number]['notes']>[number];

const CIRCUITS: readonly string[] = ['light-circuit', 'power-circuit', 'ac-circuit'];
const WATER_PIPES: readonly string[] = ['cold-water', 'hot-water', 'waste', 'soil'];
/** Lines outside the house. They cover no wall or floor inside it. */
export const OUTSIDE_KINDS: ReadonlySet<Part['kind']> = new Set([
  'sump',
  'pump',
  'chamber',
  'sewer-line',
  'septic-tank',
]);

const reached = (part: Part, step: string) =>
  part.stepsDone > (BUILD_PART_STEPS[part.kind] as readonly string[]).indexOf(step);
const sharesRoom = (a: Part, b: Part) =>
  a.level === b.level && a.roomIds.some((room) => b.roomIds.includes(room));

/** One wired board on the floor, or in the house, and one joined earth are enough to test. */
function boardAndEarth(part: Part, parts: Part[]): { open: Hold[]; notes: Note[] } {
  const boards = parts.filter((p) => p.kind === 'distribution-board');
  const own = boards.filter((p) => p.level === part.level);
  const groups = [
    { parts: own.length ? own : boards, step: 'wire' },
    { parts: parts.filter((p) => p.kind === 'earthing'), step: 'connected' },
  ];
  const pending = groups
    .filter((g) => g.parts.length > 0 && !g.parts.some((p) => reached(p, g.step)))
    .flatMap((g) => g.parts.map((p) => p.id));
  const absent = groups.some((g) => g.parts.length === 0);
  return {
    open: pending.length ? [{ code: 'board-and-earth', pending }] : [],
    notes: absent ? [{ code: 'not-recorded', check: 'board-and-earth', roomIds: [] }] : [],
  };
}

function fixtureCheck(part: Part, parts: Part[]): Hold[] {
  const pending = parts
    .filter((p) => p.kind === 'floor' && sharesRoom(p, part) && !reached(p, 'tile'))
    .map((p) => p.id);
  return pending.length ? [{ code: 'tiles-done', pending }] : [];
}

/** Tiles hide the waterproofing, so a wet room is filled with water before them. */
function pondingCheck(part: Part, input: GuardInput): Hold[] {
  if (!input.openWetLevels?.includes(part.level)) return [];
  const wet = input.parts.some((p) => WATER_PIPES.includes(p.kind) && sharesRoom(p, part));
  return wet ? [{ code: 'ponding-test', pending: [] }] : [];
}

/** Order between trades. Asked for by the caller, so older callers get their old answers. */
export function tradeChecks(part: Part, step: string | null, input: GuardInput) {
  const none = { open: [] as Hold[], notes: [] as Note[] };
  if (step === 'tile') return { ...none, open: pondingCheck(part, input) };
  if (!input.tradeChecks) return none;
  if (step === 'fixtures') return { ...none, open: fixtureCheck(part, input.parts) };
  if (step === 'fittings-test' && CIRCUITS.includes(part.kind))
    return boardAndEarth(part, input.parts);
  return none;
}
