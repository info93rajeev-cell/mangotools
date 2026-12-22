import { add, compare, sub } from '@mangotools/engine-numeric';
import { decode, type Frame, frame, place } from './geometry.ts';
import { position, type Row, records, sections, value } from './records.ts';
import { type Entity, entity, type Point, type Skipped } from './schema.ts';
import { calibration } from './units.ts';

type Source = ReturnType<typeof sections>;
type State = {
  source: Source;
  entities: Entity[];
  unread: Skipped[];
  budget: number;
  points: number;
  visits: number;
};
function skip(s: State, row: Row, layer: string, stack: Frame[]) {
  const p = position(row);
  s.unread.push({ reason: row.kind.slice(0, 48), layer, at: p ? place(p, stack) : null });
}
function expand(s: State, row: Row, layer: string, stack: Frame[]) {
  const block = s.source.blocks.get(value(row, 2)?.toUpperCase() ?? '');
  const transform = block && frame(row, block.base);
  if (!block || !transform) {
    skip(s, row, layer, stack);
    return true;
  }
  return visit(s, block.rows, layer, [transform, ...stack]);
}
function emit(s: State, row: Row, children: Row[], layer: string, stack: Frame[]) {
  const result = entity.safeParse(decode(row, children, stack, layer));
  if (!result.success) {
    skip(s, row, layer, stack);
    return true;
  }
  s.entities.push(result.data);
  s.points += result.data.points.length;
  if (s.points > 80000 || s.entities.length > 20000) return false;
  return row.kind !== 'INSERT' || expand(s, row, layer, stack);
}
function overLimit(s: State, name: string) {
  return ++s.visits > 30000 || s.budget < 0 || s.source.layers.size > 512 || name.length > 255;
}
function visit(s: State, rows: Row[], parent: string, stack: Frame[]): boolean {
  if (stack.length > 12) return false;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    s.budget -= row.values.length;

    const layer = value(row, 8) ?? '0',
      name = layer === '0' ? parent : layer;
    s.source.layers.add(name);
    if (overLimit(s, name)) return false;
    if (row.kind === 'SEQEND') continue;
    const children: Row[] = [];
    while (row.kind === 'POLYLINE' && rows[i + 1]?.kind === 'VERTEX') {
      children.push(rows[++i]);
      s.budget -= rows[i].values.length + 1;
    }
    if (s.budget < 0 || children.length > 10000 || !emit(s, row, children, name, stack))
      return false;
  }
  return true;
}
function bounds(entities: Entity[]) {
  const first = entities[0]?.points[0];
  if (!first) return null;
  const min: Point = { ...first },
    max: Point = { ...first };
  function include(e: Entity) {
    for (const point of e.points) {
      for (const k of ['x', 'y'] as const) {
        const a = sub(point[k], e.radius ?? '0'),
          b = add(point[k], e.radius ?? '0');
        if (compare(min[k], a) > 0) min[k] = a;
        if (compare(max[k], b) < 0) max[k] = b;
      }
    }
  }
  entities.forEach(include);
  return { min, max };
}
export function readDxf(text: string) {
  const rows = records(text);
  if (typeof rows === 'string') return rows;
  const source = sections(rows);
  if (!source.model.length) return 'CIVIL_DXF_INVALID';
  const s: State = { source, entities: [], unread: [], points: 0, budget: 500000, visits: 0 };
  if (!visit(s, source.model, '0', [])) return 'CIVIL_DXF_LIMIT';
  const { entities, unread } = s;
  const { insUnits, layers } = source;
  return {
    entities,
    unread,
    insUnits,
    layers: [...layers],
    extents: source.extents ?? bounds(entities),
    ...calibration(insUnits, entities),
  };
}
