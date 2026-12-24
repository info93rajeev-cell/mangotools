/** What is asked about each kind of room work, and what to warn about. Nothing here stops a save. */
import type { BuildPart, BuildRoom } from '@mangotools/runtime';
import { OUTSIDE_ID, ROOF_ID } from './roomPlaces.ts';
import type { ChoiceKey, Choices, Kind } from './roomWork.ts';

export const CIRCUITS: readonly Kind[] = ['light-circuit', 'power-circuit', 'ac-circuit'];
const INDOOR: readonly Kind[] = [
  'floor',
  ...CIRCUITS,
  'distribution-board',
  'earthing',
  'cold-water',
  'hot-water',
  'waste',
  'soil',
  'vent',
  'rainwater',
  'tank',
];
const ROOF: readonly Kind[] = ['tank', 'rainwater', 'vent', 'cold-water', 'light-circuit'];
const OUTSIDE: readonly Kind[] = [
  'earthing',
  'light-circuit',
  'power-circuit',
  'sump',
  'pump',
  'cold-water',
  'sewer-line',
  'chamber',
  'septic-tank',
  'rainwater',
];

export function kindsFor(room: BuildRoom): readonly Kind[] {
  if (room.id === ROOF_ID) return ROOF;
  return room.id === OUTSIDE_ID ? OUTSIDE : INDOOR;
}

const SUPPLY = ['pipe', 'material'];
const DRAIN = ['pipe', 'slope'];
const FIELDS: Readonly<Partial<Record<Kind, readonly string[]>>> = {
  floor: [],
  'distribution-board': ['ways', 'main', 'rccb'],
  earthing: ['type', 'wire'],
  'cold-water': SUPPLY,
  'hot-water': SUPPLY,
  waste: DRAIN,
  soil: DRAIN,
  'sewer-line': DRAIN,
  vent: ['pipe'],
  rainwater: ['pipe'],
  tank: ['litres'],
  sump: ['litres'],
  'septic-tank': ['litres'],
  pump: [],
  chamber: [],
};

/** Asked for this kind, plus anything an older version saved, so that nothing is lost. */
export function factKeys(kind: Kind, saved: Record<string, string> = {}): string[] {
  const asked = FIELDS[kind] ?? ['name', 'circuit', 'breaker', 'wire'];
  return [...asked, ...Object.keys(saved).filter((key) => !asked.includes(key))];
}

const WIRES = ['1.5 mm²', '2.5 mm²', '4 mm²', '6 mm²', '10 mm²'];
const SUPPLY_SIZES = ['15 mm', '20 mm', '25 mm', '32 mm', '40 mm', '50 mm'];
const DRAIN_SIZES = ['50 mm', '75 mm', '110 mm', '160 mm'];
const LISTS: Readonly<Record<string, readonly string[]>> = {
  breaker: ['6 A', '10 A', '16 A', '20 A', '25 A', '32 A', '40 A'],
  main: ['32 A', '40 A', '63 A'],
  rccb: ['30 mA'],
};

/** Usual sizes to pick from. Undefined means the box is typed in. */
export function factOptions(kind: Kind, key: string): readonly string[] | undefined {
  if (key === 'wire') return kind === 'earthing' ? undefined : WIRES;
  if (key === 'pipe') return FIELDS[kind] === SUPPLY ? SUPPLY_SIZES : DRAIN_SIZES;
  return LISTS[key];
}

/** A WC needs the wide pipe, so it is filled in from the start. */
export const firstFacts = (kind: Kind): Record<string, string> =>
  kind === 'soil' ? { pipe: '110 mm' } : {};

const number = (text: string | undefined) => {
  const found = /\d+(?:\.\d+)?/.exec(text ?? '')?.[0];
  return found ? Number(found) : undefined;
};

/** Largest breaker that still guards each copper wire in a house conduit, in ampere. */
const MAX_BREAKER: readonly [wire: number, breaker: number][] = [
  [1.5, 10],
  [2.5, 16],
  [4, 25],
  [6, 32],
];

const isWet = (room: BuildRoom) =>
  /toilet|bath|\bwc\b|\bw\.c|बाथ|टॉयलेट|शौच|स्नान/i.test(`${room.name} ${room.nameHi ?? ''}`);

export type RoomWarning =
  | 'breakerBig'
  | 'wireThin'
  | 'wetSocket'
  | 'soilThin'
  | 'slopeFlat'
  | 'noVent';

function circuitWarnings(kind: Kind, facts: Record<string, string>, room: BuildRoom) {
  const out: RoomWarning[] = [];
  const wire = number(facts.wire);
  const breaker = number(facts.breaker);
  if (wire !== undefined) {
    // A thinner wire than any in the table is never better than the thinnest one there.
    const limit = MAX_BREAKER.filter(([size]) => size <= wire).at(-1) ?? MAX_BREAKER[0];
    if (breaker !== undefined && wire <= 6 && breaker > limit[1]) out.push('breakerBig');
    if (kind !== 'light-circuit' && wire < 2.5) out.push('wireThin');
  }
  if (kind !== 'light-circuit' && isWet(room)) out.push('wetSocket');
  return out;
}

/** 100/110 mm drains need 1 in 57 or steeper, 150/160 mm need 1 in 100 (IS 1742). */
function isFlat(pipe: number | undefined, slope: string | undefined): boolean {
  const run = number(slope?.replace(/^\s*1\s*(?::|in|में)\s*/i, ''));
  if (pipe === undefined || run === undefined) return false;
  if (pipe >= 100 && pipe <= 110) return run > 57;
  return pipe >= 150 && pipe <= 160 && run > 100;
}

/** Things to ask an engineer about. The person can still save what is really there. */
export function roomWarnings(
  kind: Kind,
  facts: Record<string, string>,
  room: BuildRoom,
  hasVent: boolean,
): RoomWarning[] {
  if (CIRCUITS.includes(kind)) return circuitWarnings(kind, facts, room);
  const out: RoomWarning[] = [];
  const pipe = number(facts.pipe);
  if (kind === 'soil' && pipe !== undefined && pipe < 100) out.push('soilThin');
  if (FIELDS[kind] === DRAIN && isFlat(pipe, facts.slope)) out.push('slopeFlat');
  if (kind === 'soil' && !hasVent) out.push('noVent');
  return out;
}

/** The same questions for work that is already saved, for the slip and the part card. */
export function partWarnings(part: BuildPart, rooms: readonly BuildRoom[]): RoomWarning[] {
  const room = rooms.find((r) => r.id === part.roomIds[0]);
  if (!part.facts || !room) return [];
  // A missing vent belongs to the room and not to this pipe.
  return roomWarnings(part.kind as Kind, part.facts, room, true);
}

export const kindOf = (key: ChoiceKey): Kind => key.split(':')[0] as Kind;

/** The next free place for a second circuit of the same kind. */
export function nextKey(choices: Choices, kind: Kind): ChoiceKey | undefined {
  if (!choices[kind]) return kind;
  for (let n = 2; n <= 20; n += 1) if (!choices[`${kind}:${n}`]) return `${kind}:${n}`;
  return undefined;
}
