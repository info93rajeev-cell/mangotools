import {
  type BuildModel,
  type BuildPart,
  type BuildRoom,
  getWorkerHost,
} from '@mangotools/runtime';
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
] as const;
export type Kind = (typeof types)[number];
export type Choices = Partial<Record<Kind, Record<string, string>>>;
export function factKeys(kind: Kind) {
  if (kind === 'floor') return [];
  return types.indexOf(kind) <= 5 ? ['circuit', 'breaker', 'wire'] : ['pipe', 'slope'];
}
export function managed(p: BuildPart) {
  return (
    p.schematic &&
    p.roomIds.length === 1 &&
    p.id === `work:${p.roomIds[0]}:${p.kind}` &&
    types.some((k) => k === p.kind)
  );
}
export function roomChoices(model: BuildModel, id: string): Choices {
  return Object.fromEntries(
    model.parts
      .filter((p) => managed(p) && p.roomIds[0] === id)
      .map((p) => [p.kind, p.facts ?? {}]),
  );
}
function roomInput(model: BuildModel, r: BuildRoom, choices: Choices) {
  if (!r.box || r.level < 0) throw Error('ROOM');
  const walls = model.parts
    .filter(
      (p) => p.kind === 'wall' && p.confirmed && p.level === r.level && p.roomIds.includes(r.id),
    )
    .map(({ id, boxes }) => ({ id, boxes }));
  const selected = types
    .filter((k) => choices[k])
    .map((kind) => {
      const facts = Object.fromEntries(
        factKeys(kind)
          .map((key) => [key, choices[kind]?.[key]?.trim()])
          .filter(([, value]) => !!value),
      );
      return { kind, ...(Object.keys(facts).length && { facts }) };
    });
  return { ...r, storeyHeightMm: String(r.box.dz), confirmed: true, walls, choices: selected };
}
export async function roomChanges(model: BuildModel, ids: string[], choices: Choices) {
  const rooms = ids
    .map((id) => model.rooms.find((r) => r.id === id))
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
  return { model: { ...model, parts: merged }, removed, snapshot: model };
}
export function applyRoomChanges(
  current: BuildModel | undefined,
  change: Awaited<ReturnType<typeof roomChanges>>,
  allowRemoval: boolean,
) {
  if (!current || JSON.stringify(current) !== JSON.stringify(change.snapshot)) throw Error('STALE');
  if (change.removed.length && !allowRemoval) throw Error('CONFIRM');
  return change.model;
}
