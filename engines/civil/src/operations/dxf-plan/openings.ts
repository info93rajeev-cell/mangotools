import { add, compare, sub } from '@mangotools/engine-numeric';
import type { Entity } from '../dxf-entities/schema.ts';
import { at, inside, type Line, lt, mm, type Scene, type Wall } from './lines.ts';
import type { Heights } from './schema.ts';
export type Cut = {
  a: string;
  b: string;
  mark: string;
  kind: 'door' | 'window';
  sill: string;
  head: string;
};
function swing(e: Entity, w: Wall, scale: string) {
  const p = e.points[0],
    centre = mm(p, scale);
  const cross = w.axis === 'x' ? centre.y : centre.x;
  if (!e.radius || !inside(cross, w.k, w.end)) return;
  const angles = [e.start, e.end].map((a) => ((Number(a) % 360) + 360) % 360);
  const axis = w.axis === 'x' ? 0 : 90;
  const forward = angles.includes(axis);
  if (!forward && !angles.includes(axis + 180)) return;
  const edge = mm(
    { ...p, [w.axis]: forward ? add(p[w.axis], e.radius) : sub(p[w.axis], e.radius) },
    scale,
  );
  const a = forward ? centre[w.axis] : edge[w.axis],
    b = forward ? edge[w.axis] : centre[w.axis];
  if (lt(a, b) && inside(a, w.a, w.b) && inside(b, w.a, w.b)) return { a, b };
}
function doors(s: Scene, walls: Wall[], h: Heights, scale: string, cuts: Map<Wall, Cut[]>) {
  for (const [i, e] of s.doors.entries()) {
    const matches = walls.flatMap((w) => {
      const span = swing(e, w, scale);
      return span ? [{ w, span }] : [];
    });
    if (matches.length !== 1) {
      s.unread.push({ at: mm(e.points[0], scale), layer: e.layer, reason: 'door-wall' });
      continue;
    }
    const { w, span } = matches[0];
    cuts
      .get(w)
      ?.push({ ...span, kind: 'door', mark: `D${String(i + 1)}`, sill: '0', head: h.doorMm });
  }
}
function outline(w: Wall, line: Line, lines: Line[]) {
  if (line.axis !== w.axis || line.k !== w.k || lt(line.a, w.a) || lt(w.b, line.b)) return false;
  return lines.some(
    (o) => o.axis === line.axis && o.k === w.end && o.a === line.a && o.b === line.b,
  );
}
function belongs(l: Line, w: Wall, a: string, b: string) {
  return l.axis === w.axis
    ? l.a === a && l.b === b && inside(l.k, w.k, w.end)
    : l.a === w.k && l.b === w.end && inside(l.k, a, b);
}
function windows(s: Scene, walls: Wall[], h: Heights, cuts: Map<Wall, Cut[]>) {
  const used = new Set<Line>();
  let i = 0;
  for (const line of s.windows) {
    if (used.has(line)) continue;
    const matches = walls.filter((w) => outline(w, line, s.windows));
    if (matches.length !== 1) continue;
    const w = matches[0],
      { a, b } = line,
      mark = `W${String(++i)}`;
    const size = h.overrides?.find((o) => o.mark === mark) ?? h.windowSize;
    cuts.get(w)?.push({ a, b, mark, kind: 'window', sill: size.sillMm, head: size.headMm });
    for (const l of s.windows) {
      if (belongs(l, w, a, b)) used.add(l);
    }
  }
  for (const line of s.windows)
    if (!used.has(line)) s.unread.push({ at: at(line), layer: line.layer, reason: 'window-wall' });
}
export function openings(s: Scene, walls: Wall[], h: Heights, scale: string) {
  const cuts = new Map<Wall, Cut[]>(walls.map((w) => [w, []]));
  doors(s, walls, h, scale, cuts);
  windows(s, walls, h, cuts);
  for (const [w, list] of cuts) {
    list.sort((a, b) => compare(a.a, b.a));
    let prev = w.a;
    for (const cut of list) {
      if (lt(cut.a, prev) || !lt(cut.sill, cut.head) || lt(h.wallMm, cut.head)) return;
      prev = cut.b;
    }
  }
  return cuts;
}
