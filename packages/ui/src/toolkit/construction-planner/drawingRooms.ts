import {
  type BuildBox,
  type BuildModel,
  type BuildPart,
  type ConstructionProject,
  getWorkerHost,
} from '@mangotools/runtime';
import { type Fields, readLayout, type TextPage } from './drawingPlacement.ts';
import { floorDetails, linkRooms } from './roomLinks.ts';
import { floorFields, savedHeights } from './sheetHeights.ts';
export function roomHeights(p: ConstructionProject, level: number): Fields {
  const columns = floorDetails(p.buildModel, level);
  if (!p.sheetHeights) return columns;
  const floor = floorFields(savedHeights(p.sheetHeights), level);
  if (
    columns.height &&
    (columns.height !== floor.storeyHeightMm || columns.base !== floor.floorTopMm)
  )
    return {};
  return { base: floor.floorTopMm, height: floor.storeyHeightMm };
}
export interface Room {
  id: string;
  name: string;
  size: string;
  x: string;
  y: string;
  dx: string;
  dy: string;
  box?: BuildBox;
  issue?: string;
}
export interface Wall {
  id: string;
  rooms: string[];
  boxes: BuildBox[];
}
export interface Opening {
  id: string;
  mark: string;
  size: string;
  wall?: string;
  box?: BuildBox;
}
export interface Plan {
  rooms: Room[];
  walls: Wall[];
  openings: Opening[];
  writtenThickness?: string;
  issues: string[];
}
export function roomId(level: number, r: Room) {
  const id = [r.id, r.dx, r.dy].join(',');
  return `bay:${level}:${id}`;
}
function partId(level: number, id: string) {
  return `plan:${level}:${id}`;
}
export async function readRooms(page: TextPage, f: Fields, previous?: Plan) {
  const grid = await readLayout(page);
  if (!grid.ready) throw Error('GRID');
  const locations = previous?.openings
    .filter((o) => f[o.id])
    .map((o) => ({ id: o.id, wall: f[o.id], offset: f[`${o.id}offset`], sill: f[`${o.id}sill`] }));
  const response = await getWorkerHost().run(
    'civil.drawing.rooms@1',
    {
      ...page,
      grid: { confirmed: grid.ready, lines: grid.lines },
      height: f.height || undefined,
      base: f.base || undefined,
      thickness: f.thickness || undefined,
      locations,
    },
    {},
  );
  if (!response.ok) throw Error(response.error.code);
  return response.value as Plan;
}
function combine(existing: BuildPart[], next: BuildPart) {
  const old = existing.find((p) => p.id === next.id);
  if (!old) {
    existing.push(next);
    return;
  }
  // A wall keeps the name it was first saved with. Its position is in the id.
  const renamed = next.kind !== 'wall' && old.mark !== next.mark;
  if (old.kind !== next.kind || renamed) throw Error('CONFLICT');
  if (JSON.stringify(old.boxes) !== JSON.stringify(next.boxes)) {
    if (old.log.length || old.kind !== 'wall' || old.boxes.length !== 1) throw Error('CONFLICT');
    old.boxes = next.boxes;
  }
  old.roomIds = [...new Set([...old.roomIds, ...next.roomIds])];
}
function reuseCuts(model: BuildModel, id: string, roomIds: string[]) {
  const attached = model.parts.filter((p) => p.facts?.wall === id);
  if (!attached.length) return false;
  const old = model.parts.find((p) => p.id === id);
  if (!old) throw Error('CONFLICT');
  for (const p of [...attached, old]) p.roomIds = [...new Set([...p.roomIds, ...roomIds])];
  return true;
}
function walls(model: BuildModel, plan: Plan, level: number, selected: Set<string>) {
  for (const [i, wall] of plan.walls.entries()) {
    const roomIds = wall.rooms
      .filter((id) => selected.has(id))
      .map((id) => roomId(level, plan.rooms.find((r) => r.id === id) as Room));
    const openings = plan.openings.filter((o) => o.wall === wall.id);
    if (!roomIds.length) {
      if (openings.length) throw Error('ORPHAN');
      continue;
    }
    const common = { level, confirmed: true, log: [], roomIds };
    const id = partId(level, wall.id);
    if (!openings.length && reuseCuts(model, id, roomIds)) continue;
    combine(model.parts, { ...common, id, mark: `Wall ${i + 1}`, kind: 'wall', boxes: wall.boxes });
    insertOpenings(model, level, id, openings);
  }
}
function insertOpenings(model: BuildModel, level: number, id: string, openings: Opening[]) {
  const roomIds = model.parts.find((p) => p.id === id)?.roomIds ?? [];
  const common = { level, roomIds, confirmed: true, log: [] };
  for (const o of openings) {
    if (!o.box) throw Error('POSITION');
    combine(model.parts, {
      ...common,
      id: partId(level, o.id),
      mark: o.mark,
      kind: o.mark.startsWith('D') ? 'door' : 'window',
      boxes: [o.box],
      facts: { wall: id, size: o.size },
    });
  }
}
function addRooms(rooms: BuildModel['rooms'], plan: Plan, level: number, selected: Set<string>) {
  for (const key of selected) {
    const r = plan.rooms.find((r) => r.id === key);
    if (!r?.box || r.issue) throw Error('SIZE');
    const id = roomId(level, r);
    const saved = rooms.find((x) => x.id === id);
    if (saved && (saved.name !== r.name || JSON.stringify(saved.box) !== JSON.stringify(r.box)))
      throw Error('CONFLICT');
    if (!saved) rooms.push({ id, name: r.name, level, box: r.box });
  }
}
export function confirmedModel(
  snapshot: ConstructionProject,
  plan: Plan,
  level: number,
  selected: Set<string>,
  assign: Fields = {},
): BuildModel {
  if (!selected.size || plan.issues.length) throw Error('REVIEW');
  const rooms = [...(snapshot.buildModel?.rooms ?? [])];
  const parts = (snapshot.buildModel?.parts ?? []).map((p) => ({ ...p }));
  addRooms(rooms, plan, level, selected);
  for (const part of parts) {
    const key = assign[part.id];
    if (part.level === level && !part.boxes.length && selected.has(key))
      part.roomIds = [
        ...new Set([...part.roomIds, roomId(level, plan.rooms.find((r) => r.id === key) as Room)]),
      ];
  }
  walls({ parts, rooms }, plan, level, selected);
  if (parts.length > 5000 || rooms.length > 500) throw Error('LIMIT');
  // Faults and other choices kept on the model must survive a new room.
  return { ...snapshot.buildModel, rooms, parts: linkRooms(parts, rooms) };
}
export function saveRooms(
  p: ConstructionProject,
  snapshot: ConstructionProject,
  model: BuildModel,
) {
  if (
    p.id !== snapshot.id ||
    JSON.stringify(p.sheetHeights) !== JSON.stringify(snapshot.sheetHeights) ||
    p.currentRevisionNumber !== snapshot.currentRevisionNumber ||
    JSON.stringify(p.buildModel) !== JSON.stringify(snapshot.buildModel)
  )
    throw Error('STALE');
  return { ...p, buildModel: model };
}
