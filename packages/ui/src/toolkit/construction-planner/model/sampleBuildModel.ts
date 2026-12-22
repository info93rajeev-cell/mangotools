import type { BuildBox, BuildModel, BuildPart, BuildRoom } from '@mangotools/runtime';
import { addRoomMep, isoOffsetDate, makeBox, pushSeedPart } from './sampleBuildMep.ts';

const X = [0, 3500, 7500] as const;
const Y = [0, 4000, 8500] as const;
const FH = 3450;

const FOOTING_SPEC: Record<number, [number, number, string]> = {
  1: [1200, 350, '10 @ 150 both ways'],
  2: [1500, 400, '12 @ 150 both ways'],
  3: [1800, 450, '12 @ 125 both ways'],
};
const COLUMN_SPEC: Record<number, [number, number, string]> = {
  1: [230, 300, '6-12 mm, 8 @ 150'],
  2: [230, 380, '6-16 mm, 8 @ 150'],
  3: [300, 380, '8-16 mm, 8 @ 150'],
};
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
const ROOM_DEFS = [
  { id: 'r0', name: 'Kitchen / रसोई', i: 0, j: 0 },
  { id: 'r1', name: 'Living / बैठक', i: 1, j: 0 },
  { id: 'r2', name: 'Stair + toilet / सीढ़ी व बाथरूम', i: 0, j: 1 },
  { id: 'r3', name: 'Bedroom / सोने का कमरा', i: 1, j: 1 },
] as const;

const gridKind = (i: number, j: number) => (i === 1 && j === 1 ? 3 : i !== 1 && j !== 1 ? 1 : 2);
const gridLabel = (i: number, j: number) => `${'ABC'[j]}${i + 1}`;
const nearRooms = (i: number, j: number) =>
  ROOM_DEFS.filter((r) => (i === r.i || i === r.i + 1) && (j === r.j || j === r.j + 1)).map(
    (r) => r.id,
  );

function addColumnGridNode(parts: BuildPart[], i: number, j: number, baseDate: Date): void {
  const x = X[i];
  const y = Y[j];
  const k = gridKind(i, j);
  const f = FOOTING_SPEC[k];
  const c = COLUMN_SPEC[k];
  const g = gridLabel(i, j);
  const rs = nearRooms(i, j);
  pushSeedPart(parts, {
    id: `F${k}-${g}@-1`,
    mark: `F${k}-${g}`,
    kind: 'footing',
    level: -1,
    roomIds: rs,
    boxes: [
      makeBox(x - f[0] / 2, y - f[0] / 2, -f[1] - 900, f[0], f[0], f[1]),
      makeBox(x - c[0] / 2, y - c[1] / 2, -900, c[0], c[1], 900),
    ],
    done: 3,
    date: isoOffsetDate(baseDate, -20),
    facts: { size: `${f[0]} × ${f[0]} × ${f[1]} mm`, bars: f[2] },
  });
  for (let n = 0; n < 2; n += 1) {
    const colId = `C${k}-${g}@${n}`;
    const lastLog =
      colId === 'C2-B1@1'
        ? { date: isoOffsetDate(baseDate, -1), by: 'सुरेश ठेकेदार', note: 'तराई के 7 दिन पूरे' }
        : undefined;
    pushSeedPart(parts, {
      id: colId,
      mark: `C${k}-${g}`,
      kind: 'column',
      level: n,
      roomIds: rs,
      boxes: [makeBox(x - c[0] / 2, y - c[1] / 2, n * FH, c[0], c[1], 3000)],
      done: n === 0 || j < 2 ? 3 : 1,
      date: isoOffsetDate(baseDate, n === 0 ? -12 : -5),
      facts: { size: `${c[0]} × ${c[1]} mm`, bars: c[2] },
      plannedFor: n === 1 && g === 'C1' ? isoOffsetDate(baseDate, 1) : undefined,
      lastLog,
    });
  }
}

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

function addWallAndOpening(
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

function addBeamWallSpan(
  parts: BuildPart[],
  spec: {
    level: number;
    rs: string[];
    mark: string;
    box: BuildBox;
    bars: string;
    wallId: string;
    ax: 0 | 1;
    a: number;
    b: number;
    at: number;
    out?: string;
  },
  baseDate: Date,
): void {
  pushSeedPart(parts, {
    id: `${spec.mark}@${spec.level}`,
    mark: spec.mark,
    kind: 'beam',
    level: spec.level,
    roomIds: spec.rs,
    boxes: [spec.box],
    done: spec.level > 0 ? 0 : 3,
    date: isoOffsetDate(baseDate, -10),
    facts: { size: `${spec.ax ? 230 : 230} × ${spec.ax ? 450 : 380} mm`, bars: spec.bars },
  });
  addWallAndOpening(
    parts,
    {
      id: spec.wallId,
      level: spec.level,
      rs: spec.rs,
      ax: spec.ax,
      a: spec.a,
      b: spec.b,
      at: spec.at,
      z: spec.level * FH,
      out: spec.out,
    },
    baseDate,
  );
}

function roomsForH(i: number, j: number): string[] {
  return [...(j < 2 ? [`r${j * 2 + i}`] : []), ...(j > 0 ? [`r${(j - 1) * 2 + i}`] : [])];
}

function roomsForV(i: number, j: number): string[] {
  return [...(i < 2 ? [`r${j * 2 + i}`] : []), ...(i > 0 ? [`r${j * 2 + i - 1}`] : [])];
}

function addHorizontalSpan(
  parts: BuildPart[],
  level: number,
  i: number,
  j: number,
  baseDate: Date,
): void {
  const z = level * FH;
  const cs = (ci: number, cj: number) => COLUMN_SPEC[gridKind(ci, cj)][0] / 2;
  const a = X[i] + cs(i, j);
  const b = X[i + 1] - cs(i + 1, j);
  const out = j === 0 ? '0,-1' : j === 2 ? '0,1' : undefined;
  addBeamWallSpan(
    parts,
    {
      level,
      rs: roomsForH(i, j),
      mark: `B${i + 1}-${'ABC'[j]}${i + 1}`,
      box: makeBox(a, Y[j] - 115, z + 3000, b - a, 230, 380),
      bars: `Top 2-12, bottom ${i ? 3 : 2}-16`,
      wallId: `h${i}${j}`,
      ax: 0,
      a,
      b,
      at: Y[j],
      out,
    },
    baseDate,
  );
}

function addVerticalSpan(
  parts: BuildPart[],
  level: number,
  i: number,
  j: number,
  baseDate: Date,
): void {
  const z = level * FH;
  const cs = (ci: number, cj: number) => COLUMN_SPEC[gridKind(ci, cj)][1] / 2;
  const a = Y[j] + cs(i, j);
  const b = Y[j + 1] - cs(i, j + 1);
  const out = i === 0 ? '-1,0' : i === 2 ? '1,0' : undefined;
  addBeamWallSpan(
    parts,
    {
      level,
      rs: roomsForV(i, j),
      mark: `B${j + 3}-${i + 1}${'AB'[j]}`,
      box: makeBox(X[i] - 115, a, z + 3000, 230, b - a, 450),
      bars: `Top 2-${j ? 16 : 12}, bottom 3-16`,
      wallId: `v${i}${j}`,
      ax: 1,
      a,
      b,
      at: X[i],
      out,
    },
    baseDate,
  );
}

function addBeamsAndWalls(parts: BuildPart[], level: number, baseDate: Date): void {
  for (const j of [0, 1, 2])
    for (const i of [0, 1]) addHorizontalSpan(parts, level, i, j, baseDate);
  for (const i of [0, 1, 2]) for (const j of [0, 1]) addVerticalSpan(parts, level, i, j, baseDate);
}

function addRoofDetails(parts: BuildPart[], baseDate: Date): void {
  pushSeedPart(parts, {
    id: 'DB@0',
    mark: 'DB',
    kind: 'distribution-board',
    level: 0,
    roomIds: ['r1'],
    boxes: [makeBox(7340, 300, 1500, 40, 380, 480)],
    done: 1,
    date: isoOffsetDate(baseDate, -5),
    facts: { circuit: '8-way TPN DB, RCCB 30 mA, earthing IS 3043 (sample)' },
  });
  pushSeedPart(parts, {
    id: 'TANK@2',
    mark: 'TANK',
    kind: 'tank',
    level: 2,
    roomIds: ['r2'],
    boxes: [makeBox(700, 5600, 6910, 1200, 1200, 1100)],
    done: 0,
    date: isoOffsetDate(baseDate, 0),
    facts: { size: '1000 L (base per structural drawing, sample)' },
  });
  const parapets: [BuildBox, string[], string][] = [
    [makeBox(-115, -115, 6900, 7730, 115, 1000), ['r0', 'r1'], '0,-1'],
    [makeBox(-115, 8500, 6900, 7730, 115, 1000), ['r2', 'r3'], '0,1'],
    [makeBox(-115, -115, 6900, 115, 8730, 1000), ['r0', 'r2'], '-1,0'],
    [makeBox(7500, -115, 6900, 115, 8730, 1000), ['r1', 'r3'], '1,0'],
  ];
  parapets.forEach(([b, roomIds, out], idx) => {
    pushSeedPart(parts, {
      id: `PARAPET-${idx + 1}@2`,
      mark: `P-${idx + 1}`,
      kind: 'wall',
      level: 2,
      roomIds,
      boxes: [b],
      done: 0,
      date: isoOffsetDate(baseDate, 0),
      facts: { material: '115 mm brick, 1000 mm high (sample)', out },
    });
  });
}

export function createSampleBuildModel(referenceDate = new Date()): BuildModel {
  const rooms: BuildRoom[] = ROOM_DEFS.map((r) => ({
    id: r.id,
    name: r.name,
    level: 0,
    box: makeBox(X[r.i], Y[r.j], 0, X[r.i + 1] - X[r.i], Y[r.j + 1] - Y[r.j], FH),
  }));
  const parts: BuildPart[] = [];
  for (const i of [0, 1, 2])
    for (const j of [0, 1, 2]) addColumnGridNode(parts, i, j, referenceDate);
  for (const level of [0, 1]) {
    addBeamsAndWalls(parts, level, referenceDate);
    ROOM_DEFS.forEach((rd, r) => {
      const z = level * FH;
      const [x0, x1, y0, y1] = [X[rd.i] + 115, X[rd.i + 1] - 115, Y[rd.j] + 115, Y[rd.j + 1] - 115];
      pushSeedPart(parts, {
        id: `S${r + 1}@${level}`,
        mark: `S${r + 1}`,
        kind: 'slab',
        level,
        roomIds: [rd.id],
        boxes: [
          makeBox(X[rd.i], Y[rd.j], z + 3325, X[rd.i + 1] - X[rd.i], Y[rd.j + 1] - Y[rd.j], 125),
        ],
        done: level > 0 ? 0 : 4,
        date: isoOffsetDate(referenceDate, -9),
        facts: { size: '125 mm thick', bars: `Main 10 @ ${r === 3 ? 125 : 150}, dist 8 @ 200` },
      });
      pushSeedPart(parts, {
        id: `FL${r + 1}@${level}`,
        mark: `FL${r + 1}`,
        kind: 'floor',
        level,
        roomIds: [rd.id],
        boxes: [makeBox(x0, y0, z, x1 - x0, y1 - y0, 22)],
        done: level > 0 ? 0 : ([1, 2, 0, 2][r] ?? 0),
        date: isoOffsetDate(referenceDate, -2),
        facts: {
          material:
            r === 0 || r === 2
              ? 'Waterproof base, slope to trap'
              : 'Vitrified tile 600 × 600 (sample)',
        },
      });
      addRoomMep(parts, r, level, { x0, x1, y0, y1, z }, referenceDate);
    });
  }
  addRoofDetails(parts, referenceDate);
  return { rooms, parts };
}
