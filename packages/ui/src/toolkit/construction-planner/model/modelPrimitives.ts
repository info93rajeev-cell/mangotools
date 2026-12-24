import type { BuildBox, BuildPart } from '@mangotools/runtime';

export type Vec3 = readonly [number, number, number];
export type Color3 = readonly [number, number, number];

function hex(value: string): Color3 {
  return [
    Number.parseInt(value.slice(1, 3), 16) / 255,
    Number.parseInt(value.slice(3, 5), 16) / 255,
    Number.parseInt(value.slice(5, 7), 16) / 255,
  ];
}

export const MODEL_COLORS = {
  brick: hex('#b5532f'),
  plaster: hex('#a9adb0'),
  paint: hex('#f3e3bd'),
  concrete: hex('#b9bec4'),
  wetConcrete: hex('#8d959c'),
  wood: hex('#b98b4e'),
  steel: hex('#8a3b1e'),
  door: hex('#7a4522'),
  glass: hex('#7cc4ea'),
  tile: hex('#e9e6df'),
  screed: hex('#8f8a80'),
  done: hex('#19a35b'),
  running: hex('#ffb400'),
  pending: hex('#8fa0be'),
  selected: hex('#1665f5'),
  unconfirmed: hex('#d97706'),
  groundLight: hex('#c9d9bd'),
  groundDark: hex('#1b2c4d'),
  fixture: hex('#fafafa'),
  elLight: hex('#ff8a00'),
  elPower: hex('#e5342b'),
  elAc: hex('#c026d3'),
  plCold: hex('#1f7ae0'),
  plHot: hex('#e5342b'),
  plWaste: hex('#6b7a99'),
  plSoil: hex('#8a5a2b'),
  plVent: hex('#12a594'),
  plRain: hex('#7c5cd6'),
  plTank: hex('#0b3f9c'),
} as const;

const FACES: readonly [Vec3, readonly Vec3[]][] = [
  [
    [1, 0, 0],
    [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
  ],
  [
    [-1, 0, 0],
    [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
  ],
  [
    [0, 1, 0],
    [
      [0, 1, 0],
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
    ],
  ],
  [
    [0, -1, 0],
    [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
  ],
  [
    [0, 0, 1],
    [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  ],
  [
    [0, 0, -1],
    [
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
    ],
  ],
];

const EDGES: readonly [number, number][] = [
  [0, 1],
  [1, 3],
  [3, 2],
  [2, 0],
  [4, 5],
  [5, 7],
  [7, 6],
  [6, 4],
  [0, 4],
  [1, 5],
  [3, 7],
  [2, 6],
];

export interface SceneBuffers {
  opaque: number[];
  transparent: number[];
  lines: number[];
}

export function pushBox(
  buf: SceneBuffers,
  b: BuildBox,
  c: Color3,
  alpha: number,
  mat: number,
): void {
  const target = alpha < 1 ? buf.transparent : buf.opaque;
  for (const [n, quad] of FACES) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const v = quad[i];
      target.push(
        b.x + v[0] * b.dx,
        b.y + v[1] * b.dy,
        b.z + v[2] * b.dz,
        n[0],
        n[1],
        n[2],
        c[0],
        c[1],
        c[2],
        alpha,
        mat,
      );
    }
  }
}

function corner(b: BuildBox, i: number): Vec3 {
  return [b.x + (i & 1 ? b.dx : 0), b.y + (i & 2 ? b.dy : 0), b.z + (i & 4 ? b.dz : 0)];
}

function pushDashedEdge(buf: SceneBuffers, a: Vec3, e: Vec3, c: Color3, alpha: number): void {
  const len = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]);
  const segs = Math.max(2, Math.min(18, Math.round(len / 280)));
  for (let s = 0; s < segs; s += 2) {
    const t0 = s / segs;
    const t1 = Math.min(1, (s + 1) / segs);
    buf.lines.push(
      a[0] + (e[0] - a[0]) * t0,
      a[1] + (e[1] - a[1]) * t0,
      a[2] + (e[2] - a[2]) * t0,
      0,
      0,
      1,
      c[0],
      c[1],
      c[2],
      alpha,
      9,
      a[0] + (e[0] - a[0]) * t1,
      a[1] + (e[1] - a[1]) * t1,
      a[2] + (e[2] - a[2]) * t1,
      0,
      0,
      1,
      c[0],
      c[1],
      c[2],
      alpha,
      9,
    );
  }
}

export function pushWire(
  buf: SceneBuffers,
  b: BuildBox,
  c: Color3,
  alpha: number,
  dashed = false,
): void {
  for (const [i0, i1] of EDGES) {
    const a = corner(b, i0);
    const e = corner(b, i1);
    if (dashed) pushDashedEdge(buf, a, e, c, alpha);
    else {
      buf.lines.push(a[0], a[1], a[2], 0, 0, 1, c[0], c[1], c[2], alpha, 9);
      buf.lines.push(e[0], e[1], e[2], 0, 0, 1, c[0], c[1], c[2], alpha, 9);
    }
  }
}

function stirrupBox(b: BuildBox, kind: BuildPart['kind'], offset: number): BuildBox {
  if (kind === 'beam' && b.dx > b.dy) {
    return {
      x: b.x + offset,
      y: b.y + 35,
      z: b.z + 35,
      dx: 14,
      dy: Math.max(10, b.dy - 70),
      dz: Math.max(10, b.dz - 70),
    };
  }
  if (kind === 'beam' && b.dy >= b.dx) {
    return {
      x: b.x + 35,
      y: b.y + offset,
      z: b.z + 35,
      dx: Math.max(10, b.dx - 70),
      dy: 14,
      dz: Math.max(10, b.dz - 70),
    };
  }
  return {
    x: b.x + 35,
    y: b.y + 35,
    z: b.z + offset,
    dx: Math.max(10, b.dx - 70),
    dy: Math.max(10, b.dy - 70),
    dz: 14,
  };
}

export function pushSteelBars(buf: SceneBuffers, part: BuildPart, b: BuildBox): void {
  const c = MODEL_COLORS.steel;
  const t = 26;
  if (part.kind === 'slab') {
    for (let x = b.x + 100; x < b.x + b.dx; x += 300) {
      pushBox(buf, { x, y: b.y, z: b.z + 30, dx: t, dy: b.dy, dz: t }, c, 1, 0);
    }
    for (let y = b.y + 100; y < b.y + b.dy; y += 400) {
      pushBox(buf, { x: b.x, y, z: b.z + 56, dx: b.dx, dy: t, dz: t }, c, 1, 0);
    }
    return;
  }
  const len = part.kind === 'beam' ? Math.max(b.dx, b.dy) : b.dz;
  for (let a = 80; a < len; a += 300) pushWire(buf, stirrupBox(b, part.kind, a), c, 1);
}
