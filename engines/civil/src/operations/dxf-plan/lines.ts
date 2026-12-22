import { add, compare, div, mul, round, sub } from '@mangotools/engine-numeric';
import type { Entity, Point, Skipped } from '../dxf-entities/schema.ts';
import { distance } from '../dxf-entities/units.ts';
import type { Input, Role } from './schema.ts';
export type Axis = 'x' | 'y';
export type Line = { axis: Axis; a: string; b: string; k: string; layer: string };
export type Rect = { x: string; y: string; X: string; Y: string };
export type Wall = Line & { end: string };
export type Label = Point & { text: string };
export type Scene = {
  walls: Line[];
  windows: Line[];
  doors: Entity[];
  texts: Label[];
  unread: Skipped[];
  section: Line[];
};
export const lt = (a: string, b: string) => compare(a, b) < 0;
export const inside = (k: string, a: string, b: string) => !lt(k, a) && !lt(b, k);
export const min = (a: string, b: string) => (lt(a, b) ? a : b);
export const max = (a: string, b: string) => (lt(a, b) ? b : a);
export const mid = (a: string, b: string) => div(add(a, b), '2');
export function suggest(layer: string): Role {
  if (/sect|elev|detail/i.test(layer)) return 'section';
  if (/wall|masonry|brick/i.test(layer)) return 'walls';
  if (/wind|glaz|vent/i.test(layer)) return 'windows';
  if (/door|swing/i.test(layer)) return 'doors';
  if (/dim|measure/i.test(layer)) return 'dimensions';
  if (/text|room|name|label/i.test(layer)) return 'labels';
  return 'ignore';
}
export function rect(w: Wall, a = w.a, b = w.b): Rect {
  return w.axis === 'x' ? { x: a, X: b, y: w.k, Y: w.end } : { x: w.k, X: w.end, y: a, Y: b };
}
export function at(w: Line, a = w.a): Point {
  return w.axis === 'x' ? { x: a, y: w.k } : { x: w.k, y: a };
}
export function contains(p: Point, r: Rect) {
  return inside(p.x, r.x, r.X) && inside(p.y, r.y, r.Y);
}
export function mm(p: Point, scale: string) {
  return { x: round(mul(p.x, scale), 0), y: round(mul(p.y, scale), 0) };
}
function line(p: Point, q: Point, layer: string): Line | undefined {
  const axis = p.y === q.y ? 'x' : p.x === q.x ? 'y' : undefined;
  if (!axis || p[axis] === q[axis]) return;
  return {
    axis,
    a: min(p[axis], q[axis]),
    b: max(p[axis], q[axis]),
    k: axis === 'x' ? p.y : p.x,
    layer,
  };
}
function segments(s: Scene, e: Entity, role: 'walls' | 'windows' | 'section') {
  const ps = e.points;
  for (let i = 1; i < ps.length + (e.closed ? 1 : 0); i++) {
    const l = line(ps[i - 1], ps[i % ps.length], e.layer);
    if (l) s[role].push(l);
    else if (role !== 'section')
      s.unread.push({ at: ps[i - 1], layer: e.layer, reason: 'non-orthogonal' });
  }
}
function capture(s: Scene, e: Entity, role: Role) {
  if (role === 'doors' && e.kind === 'ARC') return s.doors.push(e);
  if (e.text && role !== 'section' && role !== 'dimensions')
    return s.texts.push({ ...e.points[0], text: e.text });
  if (role === 'dimensions' || e.kind === 'INSERT' || (role === 'doors' && e.kind === 'LINE'))
    return;
  if (
    (role === 'walls' || role === 'windows' || role === 'section') &&
    ['LINE', 'LWPOLYLINE', 'POLYLINE'].includes(e.kind)
  )
    return segments(s, e, role);
  if (role !== 'section') s.unread.push({ at: e.points[0], layer: e.layer, reason: e.kind });
}
export function extract(entities: Entity[], input: Input, scale: string, unread: Skipped[]) {
  const s: Scene = {
    walls: [],
    windows: [],
    doors: [],
    texts: [],
    section: [],
    unread: unread.map((t) => ({ ...t, at: t.at && mm(t.at, scale) })),
  };
  const roles = new Map(input.layers?.map((l) => [l.layer, l.role]));
  const area = input.area;
  if (!area) return s;
  const box = { x: area.min.x, y: area.min.y, X: area.max.x, Y: area.max.y };
  for (const e of entities) {
    const role = roles.get(e.layer) ?? suggest(e.layer);
    if (role === 'ignore') continue;
    if (role !== 'section' && !e.points.every((p) => contains(p, box))) {
      if (e.points.some((p) => contains(p, box)))
        s.unread.push({ reason: 'crosses-area', at: mm(e.points[0], scale), layer: e.layer });
      continue;
    }
    capture(s, role === 'doors' ? e : { ...e, points: e.points.map((p) => mm(p, scale)) }, role);
  }
  return s;
}
function matches(p: Line, q: Line) {
  if (p.axis !== q.axis || p.layer !== q.layer || !lt(p.k, q.k)) return false;
  const thick = sub(q.k, p.k);
  if (!inside(thick, '40', '600')) return false;
  const length = sub(min(p.b, q.b), max(p.a, q.a));
  // Opposite endpoints can round to adjacent millimetres at a corner.
  const reach = add(thick, '1');
  return lt(thick, length) && !lt(reach, distance(p.a, q.a)) && !lt(reach, distance(p.b, q.b));
}
function join(w: Wall, all: Wall[]) {
  let { a, b } = w;
  for (const o of all) {
    if (o.axis === w.axis || !inside(mid(w.k, w.end), o.a, o.b)) continue;
    const corner = inside(o.a, w.k, w.end) || inside(o.b, w.k, w.end);
    if (inside(w.a, o.k, o.end) && (!corner || (o.axis === 'x' && w.a === o.k))) a = o.end;
    if (inside(w.b, o.k, o.end) && (!corner || (o.axis === 'x' && w.b === o.end))) b = o.k;
  }
  return { ...w, a, b };
}
export function pair(s: Scene) {
  const walls: Wall[] = [],
    used = new Set<Line>();
  for (const p of s.walls) {
    const candidates = s.walls.filter((q) => matches(p, q));
    const q = candidates[0];
    if (candidates.length !== 1 || used.has(p) || used.has(q)) continue;
    used.add(p);
    used.add(q);
    walls.push({ ...p, a: min(p.a, q.a), b: max(p.b, q.b), end: q.k });
  }
  for (const line of s.walls) {
    if (used.has(line)) continue;
    const cap = walls.some(
      (w) =>
        w.axis !== line.axis && line.a === w.k && line.b === w.end && [w.a, w.b].includes(line.k),
    );
    if (!cap) s.unread.push({ at: at(line), reason: 'unpaired', layer: line.layer });
  }
  return walls.map((w) => join(w, walls)).filter((w) => lt(w.a, w.b));
}
