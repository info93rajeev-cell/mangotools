import {
  type BuildModel,
  type BuildPart,
  type BuildRoom,
  getWorkerHost,
} from '@mangotools/runtime';
import { factKeys, kindOf } from './roomWorkRules.ts';

export const types = [
  'floor',
  'light-circuit',
  'power-circuit',
  'ac-circuit',
  'distribution-board',
  'earthing',
  'cold-water',
  'hot-water',
  'waste',
  'soil',
  'vent',
  'rainwater',
  'tank',
  'sump',
  'pump',
  'chamber',
  'sewer-line',
  'septic-tank',
] as const;
export type Kind = (typeof types)[number];
/** The kind, or the kind with a number for a second circuit: "power-circuit:2". */
export type ChoiceKey = Kind | `${Kind}:${number}`;
export type Choices = Partial<Record<ChoiceKey, Record<string, string>>>;

const keyOf = (part: BuildPart) => part.id.slice(`work:${part.roomIds[0]}:`.length) as ChoiceKey;

export function managed(p: BuildPart) {
  return (
    p.schematic &&
    p.roomIds.length === 1 &&
    p.id.startsWith(`work:${p.roomIds[0]}:${p.kind}`) &&
    /^(?::\d+)?$/.test(p.id.slice(`work:${p.roomIds[0]}:${p.kind}`.length)) &&
    types.some((k) => k === p.kind)
  );
}
export function roomChoices(model: BuildModel, id: string): Choices {
  return Object.fromEntries(
    model.parts
      .filter((p) => managed(p) && p.roomIds[0] === id)
      .map((p) => [keyOf(p), p.facts ?? {}]),
  );
}

function choiceInput(key: ChoiceKey, data: Record<string, string>) {
  const kind = kindOf(key);
  const n = Number(key.split(':')[1] ?? 1);
  const facts = Object.fromEntries(
    factKeys(kind, data)
      .map((name) => [name, data[name]?.trim()])
      .filter(([, value]) => !!value),
  );
  return { kind, ...(n > 1 && { n }), ...(Object.keys(facts).length && { facts }) };
}

function roomInput(model: BuildModel, r: BuildRoom, choices: Choices) {
  if (r.level < 0) throw Error('ROOM');
  const walls = model.parts
    .filter(
      (p) => p.kind === 'wall' && p.confirmed && p.level === r.level && p.roomIds.includes(r.id),
    )
    .map(({ id, boxes }) => ({ id, boxes }));
  const selected = (Object.entries(choices) as [ChoiceKey, Record<string, string> | undefined][])
    .flatMap(([key, data]) => (data ? [choiceInput(key, data)] : []))
    .sort((a, b) => types.indexOf(a.kind) - types.indexOf(b.kind) || (a.n ?? 1) - (b.n ?? 1));
  // Only what the engine knows. A room can carry more, such as its Hindi name.
  return {
    id: r.id,
    name: r.name,
    level: r.level,
    ...(r.box && { box: r.box, storeyHeightMm: String(r.box.dz) }),
    confirmed: true,
    walls,
    choices: selected,
  };
}

/** `places` are the roof and the outside, which join the model with their first work. */
export async function roomChanges(
  model: BuildModel,
  ids: string[],
  choices: Choices,
  places: BuildRoom[] = [],
) {
  const added = places.filter((place) => ids.includes(place.id));
  const known = [...model.rooms, ...added];
  const rooms = ids
    .map((id) => known.find((r) => r.id === id))
    .map((r) => {
      if (!r) throw Error('ROOM');
      return roomInput(model, r, choices);
    });
  const result = await getWorkerHost().run('civil.building.room-parts@1', { rooms }, {});
  if (!result.ok) throw Error(result.error.code);
  const { parts } = result.value as { parts: BuildPart[] };
  const next = new Map(parts.map((p) => [p.id, p]));
  const removed: BuildPart[] = [];
  const updated = model.parts.flatMap((old): BuildPart[] => {
    const replacement = next.get(old.id);
    if (!managed(old) || !ids.includes(old.roomIds[0])) {
      if (replacement) throw Error('CONFLICT');
      return [old];
    }
    if (!replacement) {
      removed.push(old);
      return [];
    }
    next.delete(old.id);
    return [{ ...old, ...replacement, mark: old.mark, log: old.log, facts: replacement.facts }];
  });
  const merged = [...updated, ...next.values()];
  if (merged.length > 5000) throw Error('LIMIT');
  return { model: { ...model, rooms: known, parts: merged }, removed, snapshot: model };
}
export function applyRoomChanges(
  current: BuildModel | undefined,
  change: Awaited<ReturnType<typeof roomChanges>>,
  allowRemoval: boolean,
) {
  const now = current ?? { rooms: [], parts: [] };
  if (JSON.stringify(now) !== JSON.stringify(change.snapshot)) throw Error('STALE');
  if (change.removed.length && !allowRemoval) throw Error('CONFIRM');
  return change.model;
}
