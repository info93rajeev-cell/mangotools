import { add, compare, cosDegrees, mul, round, sinDegrees, sub } from '@mangotools/engine-numeric';
import { position, type Row, scalar, value } from './records.ts';
import type { Entity, Point } from './schema.ts';
export type Frame = {
  base: Point;
  to: Point;
  sx: string;
  sy: string;
  angle: string;
  c: string;
  s: string;
};
export function frame(row: Row, base: Point) {
  const to = position(row),
    sx = scalar(value(row, 41) ?? '1'),
    sy = scalar(value(row, 42) ?? '1'),
    angle = scalar(value(row, 50) ?? '0');
  if (!to || !sx || !sy || !angle || sx === '0' || sy === '0') return;
  if ((value(row, 70) && value(row, 70) !== '1') || (value(row, 71) && value(row, 71) !== '1'))
    return;
  const a = ((Number(angle) % 360) + 360) % 360;
  const c = cosDegrees(a),
    s = sinDegrees(a);
  if (c.ok && s.ok)
    return { base, to, sx, sy, angle, c: c.value.toFixed(16), s: s.value.toFixed(16) };
}
export function place(point: Point, stack: Frame[]) {
  return stack.reduce((p, f) => {
    const x = mul(sub(p.x, f.base.x), f.sx),
      y = mul(sub(p.y, f.base.y), f.sy);
    return {
      x: round(add(f.to.x, sub(mul(x, f.c), mul(y, f.s))), 12),
      y: round(add(f.to.y, add(mul(x, f.s), mul(y, f.c))), 12),
    };
  }, point);
}
function curve(row: Row, stack: Frame[]) {
  let radius = scalar(value(row, 40)),
    start = scalar(value(row, 50) ?? '0'),
    end = scalar(value(row, 51) ?? '360');
  if (!radius || !start || !end || compare(radius, '0') <= 0) return;
  for (const f of stack) {
    if (f.sx !== f.sy || compare(f.sx, '0') < 0) return;
    radius = mul(radius, f.sx);
    start = add(start, f.angle);
    end = add(end, f.angle);
  }
  return { radius, start, end };
}
function oldPoints(children: Row[]) {
  const points: Point[] = [];
  for (const child of children) {
    const p = position(child);
    if (!p || scalar(value(child, 42) ?? '0') !== '0') return;
    points.push(p);
  }
  return points;
}
function light(row: Row) {
  const points: Point[] = [];
  let x: string | undefined;
  for (const [code, v] of row.values) {
    if (code === 42 && scalar(v) !== '0') return;
    if (code === 10) x = scalar(v);
    if (code !== 20) continue;
    const y = scalar(v);
    if (!x || !y) return;
    points.push({ x, y });
    x = undefined;
  }
  if (value(row, 90) && Number(value(row, 90)) !== points.length) return;
  return points;
}
function vertices(row: Row, children: Row[]) {
  const points = row.kind === 'POLYLINE' ? oldPoints(children) : light(row);
  if (points && points.length >= 2) return { points, closed: (Number(value(row, 70)) & 1) === 1 };
}
function shape(row: Row, children: Row[], stack: Frame[]) {
  const first = position(row);
  if (row.kind === 'POLYLINE' || row.kind === 'LWPOLYLINE') return vertices(row, children);
  if (row.kind === 'DIMENSION') return dimension(row);
  if (!first) return;
  const points = [first];
  switch (row.kind) {
    case 'INSERT':
      return { points, block: value(row, 2) };
    case 'TEXT':
    case 'MTEXT':
      return {
        points,
        text: row.values
          .filter(([k]) => k === 1 || k === 3)
          .map((v) => v[1])
          .join('')
          .replaceAll('\\P', '\n'),
      };
    case 'LINE': {
      const last = position(row, 11);
      if (last) return { points: [first, last] };
      return;
    }
    case 'ARC':
    case 'CIRCLE': {
      const data = curve(row, stack);
      return data && { points, ...data };
    }
    default:
      return;
  }
}
function dimension(row: Row) {
  const points = [position(row, 13), position(row, 14), position(row, 11), position(row)].filter(
    (p) => p !== undefined,
  );
  if (points.length)
    return { points, text: value(row, 1) ?? '<>', measurement: scalar(value(row, 42)) };
}
export function decode(
  row: Row,
  children: Row[],
  stack: Frame[],
  layer: string,
): Entity | undefined {
  if (scalar(value(row, 230) ?? '1') !== '1') return;
  const item = shape(row, children, stack);
  if (item)
    return {
      ...item,
      kind: row.kind as Entity['kind'],
      layer,
      points: item.points.map((p) => place(p, stack)),
    };
}
