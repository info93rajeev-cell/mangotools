import { add, compare, sub } from '@mangotools/engine-numeric';
import { centreStart, whole } from '../building-part-boxes/grid.ts';
import type { Input, Plan, Room, Wall } from './schema.ts';

interface Edge {
  axis: 'x' | 'y';
  start: string;
  at: string;
  length: string;
  id: string;
}
function edges(r: Room) {
  const edge = (axis: Edge['axis'], start: string, at: string, length: string) => ({
    axis,
    start,
    at,
    length,
    id: [axis, start, at, length].join(':'),
  });
  return [
    edge('x', r.x, r.y, r.dx),
    edge('x', r.x, add(r.y, r.dy), r.dx),
    edge('y', r.y, r.x, r.dy),
    edge('y', r.y, add(r.x, r.dx), r.dy),
  ];
}
function wallPieces(e: Edge, data: Input, wall: Wall, plan: Plan) {
  const { height, base } = data;
  if (!data.thickness || !base || !height) return;
  const t = data.thickness;
  const across = centreStart(e.at, t);
  function piece(s: string, w: string, z: string, h: string) {
    const start = add(e.start, s);
    return e.axis === 'x' ? whole(start, across, z, w, t, h) : whole(across, start, z, t, w, h);
  }
  function segment(s: string, w: string, z: string, h: string) {
    if (w === '0' || h === '0') return;
    const box = piece(s, w, z, h);
    if (typeof box === 'string') plan.issues.push('range');
    else wall.boxes.push(box);
  }
  let cursor = '0';
  const cuts = data.locations
    .filter((l) => l.wall === e.id)
    .sort((a, b) => compare(a.offset, b.offset));
  for (const l of cuts) {
    const o = plan.openings.find((x) => x.id === l.id);
    if (!o || o.box || compare(l.offset, cursor) < 0) return plan.issues.push('position');
    const top = add(l.sill, o.height),
      end = add(l.offset, o.width);
    const box = piece(l.offset, o.width, add(base, l.sill), o.height);
    if (typeof box === 'string' || compare(end, e.length) > 0 || compare(top, height) > 0)
      return plan.issues.push('position');
    o.box = box;
    o.wall = e.id;
    segment(cursor, sub(l.offset, cursor), base, height);
    segment(l.offset, o.width, base, l.sill);
    segment(l.offset, o.width, add(base, top), sub(height, top));
    cursor = end;
  }
  segment(cursor, sub(e.length, cursor), base, height);
  if (wall.boxes.length > 50 || !wall.boxes.length) plan.issues.push('range');
}
export function drawWalls(data: Input, plan: Plan) {
  const byId = new Map<string, Wall>();
  for (const room of plan.rooms) {
    if (!room.box) continue;
    for (const e of edges(room)) {
      const found = byId.get(e.id);
      if (found) {
        found.rooms.push(room.id);
        continue;
      }
      const wall: Wall = { id: e.id, axis: e.axis, rooms: [room.id], boxes: [] };
      wallPieces(e, data, wall, plan);
      byId.set(e.id, wall);
    }
  }
  plan.walls = [...byId.values()];
  if (data.locations.some((l) => !byId.has(l.wall))) plan.issues.push('position');
}
