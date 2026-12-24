import { add, sub } from '@mangotools/engine-numeric';
import { lt, max, min, type Rect, rect, type Scene, type Wall } from './lines.ts';
import { type Cut, openings } from './openings.ts';
import { box, regions } from './rooms.ts';
import type { Heights, Part, Room } from './schema.ts';

function touches(room: Room, r: Rect) {
  const b = room.box,
    x = String(b.x),
    y = String(b.y);
  return (
    !lt(add(x, String(b.dx)), r.x) && !lt(r.X, x) && !lt(add(y, String(b.dy)), r.y) && !lt(r.Y, y)
  );
}
function part(
  mark: string,
  level: number,
  kind: Part['kind'],
  rooms: Room[],
  exterior: boolean,
): Part {
  return {
    id: ['dxf', level, mark].join(':'),
    level,
    kind,
    mark,
    roomIds: rooms.map((r) => r.id),
    exterior,
    log: [],
    confirmed: false,
    boxes: [],
  };
}
type State = { unread: Scene['unread']; parts: Part[]; level: number; h: Heights } & ReturnType<
  typeof regions
>;
function fill(part: Part, r: Rect, h: Heights, base: string, top: string) {
  if (!lt(r.x, r.X) || !lt(r.y, r.Y) || !lt(base, top)) return;
  const value = box(r, add(h.baseMm, base), sub(top, base));
  if (typeof value !== 'string') part.boxes.push(value);
}
function opening(state: State, w: Wall, c: Cut) {
  const r = rect(w, c.a, c.b),
    outside = state.outside(w, c.a, c.b);
  const rooms = state.rooms.filter((room) => touches(room, r));
  if (rooms.length > 2 || !rooms.length)
    state.unread.push({
      at: { x: r.x, y: r.y },
      layer: w.layer,
      reason: `check-room-links:${c.mark}`,
    });
  for (const room of rooms) {
    if (c.kind === 'door') room.door = true;
    if (outside) room.outside = true;
  }
  const p = part(c.mark, state.level, c.kind, rooms, outside);
  fill(p, r, state.h, c.sill, c.head);
  state.parts.push(p);
}
function wall(state: State, w: Wall, cuts: Cut[], index: number) {
  const { rooms, level, h } = state;
  const p = part(
    `Wall ${String(index + 1)}`,
    level,
    'wall',
    rooms.filter((r) => touches(r, rect(w))),
    state.outside(w, w.a, w.b),
  );
  let last = w.a;
  for (const c of cuts) {
    opening(state, w, c);
    fill(p, rect(w, last, c.a), h, '0', h.wallMm);
    fill(p, rect(w, c.a, c.b), h, '0', c.sill);
    fill(p, rect(w, c.a, c.b), h, c.head, h.wallMm);
    last = c.b;
  }
  fill(p, rect(w, last, w.b), h, '0', h.wallMm);
  state.parts.push(p);
}
function slab(state: State, walls: Wall[]) {
  const { h, rooms, level } = state;
  if (!h.slab) return;
  const rs = walls.map((w) => rect(w)),
    o = h.slab.overhangMm;
  const r = {
    x: sub(rs.map((r) => r.x).reduce(min), o),
    y: sub(rs.map((r) => r.y).reduce(min), o),
    X: add(rs.map((r) => r.X).reduce(max), o),
    Y: add(rs.map((r) => r.Y).reduce(max), o),
  };
  const p = part('RS1', level, 'slab', rooms, false);
  fill(p, r, h, h.wallMm, add(h.wallMm, h.slab.thicknessMm));
  state.parts.push(p);
}
export function build(walls: Wall[], s: Scene, h: Heights, scale: string, level: number) {
  const cuts = openings(s, walls, h, scale);
  if (!cuts) return;
  const state: State = { ...regions(walls, s, level, h), parts: [], unread: s.unread, h, level };
  walls.forEach((w, i) => {
    wall(state, w, cuts.get(w) ?? [], i);
  });
  slab(state, walls);
  return { rooms: state.rooms, parts: state.parts };
}
