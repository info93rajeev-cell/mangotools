import type { BuildBox, BuildPart } from '@mangotools/runtime';
import { isoOffsetDate, makeBox, pushSeedPart } from './sampleBuildMep.ts';

const WALL_DONE_GROUND: Record<string, number> = {
  h00: 2,
  v00: 2,
  h10: 3,
  v20: 3,
  v10: 3,
  h01: 1,
  h11: 3,
  h02: 1,
  v01: 1,
  v11: 1,
  h12: 3,
  v21: 3,
};

type OpeningSpec = readonly [string, number, number, number, number?];
const OPENINGS: Record<string, OpeningSpec | null> = {
  h00: ['W1', 1200, 1200, 900],
  h10: ['D1', 1000, 2100, 0],
  h01: ['D2', 900, 2100, 0],
  h11: ['D2', 900, 2100, 0, 0.75],
  h02: ['V1', 600, 450, 1650],
  h12: ['W1', 1200, 1200, 900],
  v00: ['W1', 1200, 1200, 900],
  v10: ['D2', 900, 2100, 0, 0.3],
  v20: ['W1', 1200, 1200, 900],
  v01: null,
  v11: null,
  v21: null,
};

function makeWallBoxes(
  ax: 0 | 1,
  a: number,
  b: number,
  at: number,
  z: number,
  opening: OpeningSpec | null,
) {
  const seg = (s: number, e: number, z0: number, z1: number) =>
    ax
      ? makeBox(at - 115, a + s, z + z0, 230, e - s, z1 - z0)
      : makeBox(a + s, at - 115, z + z0, e - s, 230, z1 - z0);
  if (!opening) return { wallBoxes: [seg(0, b - a, 0, 3000)], openingBoxes: [] as BuildBox[] };
  const [mark, w, h, sill, offset = 0.5] = opening;
  const p = (b - a - w) * offset;
  const wallBoxes = [seg(0, p, 0, 3000), seg(p + w, b - a, 0, 3000), seg(p, p + w, sill + h, 3000)];
  if (sill > 0) wallBoxes.push(seg(p, p + w, 0, sill));
  const f = 60;
  const isDoor = mark.startsWith('D');
  const g = (s0: number, e0: number, z0: number, z1: number, t: number) =>
    ax
      ? makeBox(at - t / 2, a + s0, z + z0, t, e0 - s0, z1 - z0)
      : makeBox(a + s0, at - t / 2, z + z0, e0 - s0, t, z1 - z0);
  return {
    wallBoxes,
    openingBoxes: [
      g(p, p + f, sill, sill + h, 120),
      g(p + w - f, p + w, sill, sill + h, 120),
      g(p, p + w, sill + h - f, sill + h, 120),
      g(p + f, p + w - f, sill + (isDoor ? 10 : 40), sill + h - f, isDoor ? 45 : 14),
    ],
  };
}

function groundOpeningDone(id: string): number {
  if (id === 'v10' || id === 'h10') return 1;
  return id === 'h11' || id === 'h12' || id === 'v21' ? 2 : 0;
}

function sampleWallLog(wallKey: string, baseDate: Date) {
  if (wallKey === 'WALL-V11@0')
    return { date: isoOffsetDate(baseDate, -6), by: 'रामू मिस्त्री', note: 'लिंटल तक जाली लगाई' };
  if (wallKey === 'WALL-H12@0')
    return { date: isoOffsetDate(baseDate, -2), by: 'रामू मिस्त्री', note: 'दूसरा कोट पूरा' };
  if (wallKey === 'WALL-V10@0')
    return { date: isoOffsetDate(baseDate, 0), by: 'रामू मिस्त्री', note: 'बैठक की तरफ़ पेंट पूरा' };
  return undefined;
}

export function addWallAndOpening(
  parts: BuildPart[],
  opts: {
    id: string;
    level: number;
    rs: string[];
    ax: 0 | 1;
    a: number;
    b: number;
    at: number;
    z: number;
    out?: string;
  },
  baseDate: Date,
): void {
  const opening = OPENINGS[opts.id] ?? null;
  const { wallBoxes, openingBoxes } = makeWallBoxes(
    opts.ax,
    opts.a,
    opts.b,
    opts.at,
    opts.z,
    opening,
  );
  if (opening) {
    pushSeedPart(parts, {
      id: `${opening[0]}-${opts.id}@${opts.level}`,
      mark: `${opening[0]}-${opts.id}`,
      kind: opening[0].startsWith('D') ? 'door' : 'window',
      level: opts.level,
      roomIds: opts.rs,
      boxes: openingBoxes,
      done: opts.level > 0 ? 0 : groundOpeningDone(opts.id),
      date: isoOffsetDate(baseDate, -7),
      facts: { size: `${opening[1]} × ${opening[2]} mm`, ...(opts.out ? { out: opts.out } : {}) },
    });
  }
  const wallKey = `WALL-${opts.id.toUpperCase()}@${opts.level}`;
  pushSeedPart(parts, {
    id: wallKey,
    mark: `Wall ${opts.id.toUpperCase()}`,
    kind: 'wall',
    level: opts.level,
    roomIds: opts.rs,
    boxes: wallBoxes,
    done: opts.level > 0 ? 0 : (WALL_DONE_GROUND[opts.id] ?? 0),
    date: isoOffsetDate(baseDate, -8),
    facts: {
      material: '230 mm brick, 1:6 mortar (sample)',
      ...(opts.out ? { out: opts.out } : {}),
    },
    plannedFor: wallKey === 'WALL-H00@0' ? isoOffsetDate(baseDate, 1) : undefined,
    lastLog: sampleWallLog(wallKey, baseDate),
  });
}
