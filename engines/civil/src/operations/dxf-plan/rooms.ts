import { add, compare, mul, sub } from '@mangotools/engine-numeric';
import { whole } from '../building-part-boxes/grid.ts';
import { distance, writtenLength } from '../dxf-entities/units.ts';
import { contains, type Label, lt, mid, type Rect, rect, type Scene, type Wall } from './lines.ts';
import type { Heights, Room } from './schema.ts';
export function box(r: Rect, z: string, h: string) {
  return whole(r.x, r.y, z, sub(r.X, r.x), sub(r.Y, r.y), h);
}
function axis(points: string[]) {
  const a = [...new Set(points)].sort(compare);
  return [sub(a[0], '1'), ...a, add(a.at(-1) ?? '0', '1')];
}
type Board = { x: string[]; y: string[]; grid: number[][] };
function flood(b: Board, x: number, y: number, n: number) {
  const stack = [[x, y]];
  while (stack.length) {
    const [i, j] = stack.pop() ?? [-1, -1];
    if (b.grid[j]?.[i] !== 0) continue;
    b.grid[j][i] = n;
    stack.push([i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]);
  }
}
function board(walls: Wall[]) {
  const rs = walls.map((w) => rect(w)),
    x = axis(rs.flatMap((r) => [r.x, r.X])),
    y = axis(rs.flatMap((r) => [r.y, r.Y]));
  const grid = y.slice(1).map(() => x.slice(1).map(() => 0 as number));
  for (const r of rs) {
    const a = x.indexOf(r.x),
      b = x.indexOf(r.X);
    for (let j = y.indexOf(r.y); j < y.indexOf(r.Y); j++) grid[j].fill(-1, a, b);
  }
  const data = { grid, x, y };
  let n = 0;
  grid.forEach((row, j) => {
    row.forEach((v, i) => {
      if (v === 0) flood(data, i, j, ++n);
    });
  });
  return data;
}
function locate(b: Board, p: Label) {
  const i = b.x.findIndex((x) => lt(p.x, x)) - 1,
    j = b.y.findIndex((y) => lt(p.y, y)) - 1;
  return { i, j, n: b.grid[j]?.[i] ?? 0 };
}
// The first flood is the exterior. Labelled areas sharing a flood stay open to each other.
function clear(b: Board, i: number, j: number, n: number): Rect {
  const row = b.grid[j];
  let a = i,
    c = i,
    lo = j,
    hi = j;
  while (row[a - 1] === n) a--;
  while (row[c + 1] === n) c++;
  const same = (r: number[]) =>
    r[a - 1] !== n && r[c + 1] !== n && r.slice(a, c + 1).every((v) => v === n);
  while (same(b.grid[lo - 1])) lo--;
  while (same(b.grid[hi + 1])) hi++;
  return { x: b.x[a], y: b.y[lo], X: b.x[c + 1], Y: b.y[hi + 1] };
}
function size(text: string) {
  const pieces = text.split(/\s*[×xX]\s*/);
  if (pieces.length !== 2) return;
  const [w, d] = pieces.map((p) => writtenLength(p, '1'));
  if (w && d) return [w, d];
}
function mismatch(actual: number, nominal: string) {
  return compare(distance(String(actual), nominal), mul(String(actual), '0.02')) > 0;
}
function names(s: Scene, b: Board) {
  const groups = new Map<number, Label[]>();
  for (const label of s.texts) {
    if (size(label.text) || /^(up|dn|down|[0-9.'"\s-]+)$/i.test(label.text)) continue;
    const { n } = locate(b, label);
    if (n <= 1) {
      s.unread.push({ at: { x: label.x, y: label.y }, reason: 'open-region', layer: '' });
      continue;
    }
    const g = groups.get(n) ?? [];
    g.push(label);
    groups.set(n, g);
  }
  return groups;
}
function roomFor(
  r: Rect,
  level: number,
  h: Heights,
  name: string,
  s: Scene,
  shared: boolean,
): Room | undefined {
  const value = box(r, h.baseMm, h.wallMm);
  if (typeof value === 'string') return;
  const written = s.texts
    .filter((l) => contains(l, r))
    .map((l) => size(l.text))
    .find(Boolean);
  const differs = !!written && (mismatch(value.dx, written[0]) || mismatch(value.dy, written[1]));
  return {
    name: name.slice(0, 500),
    level,
    id: ['dxf', level, r.x, r.y, r.X, r.Y].join(':'),
    box: value,
    shared,
    door: false,
    outside: false,
    written,
    differs,
  };
}
export function regions(walls: Wall[], s: Scene, level: number, h: Heights) {
  const b = board(walls),
    groups = names(s, b);
  const rooms = new Map<string, Room>();
  const addRoom = (i: number, j: number, n: number, text: string, shared: boolean) => {
    const r = clear(b, i, j, n),
      room = roomFor(r, level, h, text, s, shared);
    if (!room) return;
    if (shared || rooms.has(room.id))
      s.unread.push({ at: { x: r.x, y: r.y }, layer: '', reason: 'shared-region' });
    if (!rooms.has(room.id)) rooms.set(room.id, room);
  };
  for (const [n, labels] of groups) {
    for (const l of labels) {
      const { i, j } = locate(b, l);
      addRoom(i, j, n, l.text, labels.length > 1);
    }
  }
  b.grid.forEach((row, j) => {
    row.forEach((n, i) => {
      if (n <= 1 || groups.has(n)) return;
      groups.set(n, []);
      addRoom(i, j, n, `#${String(n - 1)}`, false);
    });
  });
  return {
    rooms: [...rooms.values()],
    outside: (w: Wall, a: string, bEnd: string) => {
      const r = rect(w, a, bEnd);
      const x = mid(r.x, r.X),
        y = mid(r.y, r.Y);
      const ends =
        w.axis === 'x'
          ? [
              { x, y: sub(r.y, '0.5') },
              { x, y: add(r.Y, '0.5') },
            ]
          : [
              { x: sub(r.x, '0.5'), y },
              { x: add(r.X, '0.5'), y },
            ];
      return ends.some((p) => locate(b, { ...p, text: '' }).n === 1);
    },
  };
}
