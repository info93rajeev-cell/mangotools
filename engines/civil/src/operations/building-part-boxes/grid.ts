import { add, compare, div, round, sub } from '@mangotools/engine-numeric';
import { type Box, boxSchema, type Input, type Part } from './schema.ts';

type Line = { pagePosition: number; positionMm: string };
export type Grid = { x: Line[]; y: Line[] };
function axis(lines: Input['grid']['lines'], key: 'x' | 'y') {
  const row = lines
    .filter((l) => l.axis === key)
    .sort((a, b) => compare(a.positionMm ?? '0', b.positionMm ?? '0'));
  if (
    row.length < 2 ||
    row[0].positionMm !== '0' ||
    new Set(row.map((l) => l.label)).size !== row.length
  )
    return [];
  const dir = Math.sign(row[1].pagePosition - row[0].pagePosition);
  const result: Line[] = [];
  for (const [i, m] of row.entries()) {
    if (m.positionMm === null) return [];
    if (
      i &&
      (compare(m.positionMm, result[i - 1].positionMm) <= 0 ||
        (m.pagePosition - row[i - 1].pagePosition) * dir <= 0)
    )
      return [];
    result.push({ positionMm: m.positionMm, pagePosition: m.pagePosition });
  }
  return result;
}
export function readGrid({ confirmed, lines }: Input['grid']): Grid | undefined {
  if (!confirmed) return;
  const x = axis(lines, 'x'),
    y = axis(lines, 'y');
  return x.length && y.length ? { x, y } : undefined;
}
function near(lines: Line[], p: number) {
  const closest = lines.reduce((a, b) =>
    Math.abs(p - a.pagePosition) <= Math.abs(p - b.pagePosition) ? a : b,
  );
  const index = lines.indexOf(closest);
  const neighbour = p < closest.pagePosition ? -1 : 1;
  const dir = Math.sign(lines[1].pagePosition - lines[0].pagePosition);
  const other = lines[index + dir * neighbour] ?? lines[index - dir * neighbour];
  const gap = Math.abs(other.pagePosition - closest.pagePosition);
  return Math.abs(p - closest.pagePosition) <= gap * 0.22 ? closest.positionMm : undefined;
}
function bay(lines: Line[], p: number) {
  const end = lines.findIndex(
    (l, i) => i > 0 && (l.pagePosition - p) * (lines[i - 1].pagePosition - p) < 0,
  );
  if (end < 1) return;
  return [lines[end - 1].positionMm, lines[end].positionMm] as const;
}
export function locate(box: Part['box'], grid: Grid) {
  if (!box?.width || !box.height || box.x + box.width > 1.000001 || box.y + box.height > 1.000001)
    return;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  return { x: near(grid.x, x), y: near(grid.y, y), xb: bay(grid.x, x), yb: bay(grid.y, y) };
}
export type Point = NonNullable<ReturnType<typeof locate>>;
export const centreStart = (centre: string, width: string) =>
  sub(centre, round(div(width, '2'), 0));
export function whole(x: string, y: string, z: string, dx: string, dy: string, dz: string) {
  const result = boxSchema.safeParse({
    x: Number(x),
    y: Number(y),
    z: Number(z),
    dx: Number(dx),
    dy: Number(dy),
    dz: Number(dz),
  });
  return result.success ? result.data : ('outside-range' as const);
}
export type Supports = Map<string, Box | null>;
export const key = (level: number, x: string, y: string) => [level, x, y].join('/');
export function addSupport(s: Supports, level: number, b: Box) {
  const centre = (start: number, size: number) =>
    add(String(start), round(div(String(size), '2'), 0));
  const id = key(level, centre(b.x, b.dx), centre(b.y, b.dy));
  s.set(id, s.has(id) ? null : b);
}
