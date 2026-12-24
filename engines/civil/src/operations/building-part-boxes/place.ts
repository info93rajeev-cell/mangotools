import { add, compare, sub } from '@mangotools/engine-numeric';
import { centreStart, key, type Point, type Supports, whole } from './grid.ts';
import type { Box, Member, Output, Part, Reason, Storey } from './schema.ts';

export function foundation(p: Point, m: Member, depth?: string): Box | Reason {
  if (!depth) return 'depth';
  if (!p.x || !p.y) return 'crossing';
  if (!m.lengthMm || !m.widthMm || !m.depthMm || compare(depth, m.depthMm) < 0) return 'sizes';
  return whole(
    centreStart(p.x, m.lengthMm),
    centreStart(p.y, m.widthMm),
    sub('0', depth),
    m.lengthMm,
    m.widthMm,
    m.depthMm,
  );
}

export function column(p: Point, m: Member, floor: Storey): Box | Reason {
  if (!p.x || !p.y) return 'crossing';
  if (!m.widthMm || !m.depthMm) return 'sizes';
  return whole(
    centreStart(p.x, m.widthMm),
    centreStart(p.y, m.depthMm),
    floor.floorTopMm,
    m.widthMm,
    m.depthMm,
    floor.storeyHeightMm,
  );
}
export function slab(p: Point, m: Member, floor: Storey): Box | Reason {
  if (!p.xb || !p.yb) return 'bay';
  if (!m.thicknessMm || compare(m.thicknessMm, floor.storeyHeightMm) > 0) return 'sizes';
  const [x, r] = p.xb,
    [y, t] = p.yb;
  const top = add(floor.floorTopMm, floor.storeyHeightMm);
  return whole(x, y, sub(top, m.thicknessMm), sub(r, x), sub(t, y), m.thicknessMm);
}
function ends(p: Point, level: number, s: Supports) {
  if (p.y && !p.x && p.xb) {
    const y = p.y;
    return {
      along: 'x',
      line: y,
      a: s.get(key(level, p.xb[0], y)),
      b: s.get(key(level, p.xb[1], y)),
    } as const;
  }
  if (p.x && !p.y && p.yb) {
    const x = p.x;
    return {
      along: 'y',
      line: x,
      a: s.get(key(level, x, p.yb[0])),
      b: s.get(key(level, x, p.yb[1])),
    } as const;
  }
}
export function beam(
  p: Point,
  m: Member,
  floor: Storey,
  part: Part,
  s: Supports,
  clashes: Output['clashes'],
): Box | Reason {
  if (!m.widthMm || !m.depthMm) return 'sizes';
  const pair = ends(p, part.level, s);
  if (!pair) return 'beam-line';
  const { a, b, along, line } = pair;
  if (!a || !b) return 'columns';
  const horizontal = along === 'x';
  const start = add(String(a[along]), String(horizontal ? a.dx : a.dy));
  const clear = sub(String(b[along]), start);
  if (compare(clear, '0') <= 0) return 'columns';
  const side = centreStart(line, m.widthMm);
  const z = sub(floor.beamTopMm, m.depthMm);
  if (compare(z, floor.floorTopMm) < 0) return 'level';
  const box = horizontal
    ? whole(start, side, z, clear, m.widthMm, m.depthMm)
    : whole(side, start, z, m.widthMm, clear, m.depthMm);
  if (typeof box !== 'string' && m.lengthMm && compare(clear, m.lengthMm) !== 0)
    clashes.push({ id: part.id, writtenMm: m.lengthMm, clearMm: clear });
  return box;
}
