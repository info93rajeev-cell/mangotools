/** Pure 3D scene buffer builder and ray-picker (no WebGL dependency). */
import {
  BUILD_PART_STEPS,
  BUILD_PART_TRADE,
  type BuildBox,
  type BuildPart,
  type BuildTrade,
} from '@mangotools/runtime';
import type { ModelZone } from './modelStrings.ts';

export type Vec3 = readonly [number, number, number];
export type Color3 = readonly [number, number, number];

const FH = 3450;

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

export interface SceneBuildOptions {
  parts: BuildPart[];
  zone: ModelZone;
  trade: '' | BuildTrade;
  selectedId: string;
  statusLook: boolean;
  dark: boolean;
  yaw: number;
}

type DrawBoxFn = (b: BuildBox, c: Color3, a: number, m: number) => void;

function parseOutVector(out: string | undefined): [number, number] | null {
  if (!out) return null;
  const [x, y] = out.split(',').map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [x, y];
}

export function isWallCutLow(part: BuildPart, zone: ModelZone, yaw: number): boolean {
  const out = parseOutVector(part.facts?.out);
  if (!out || zone === 'all' || zone === '-1') return false;
  return out[0] * -Math.sin(yaw) + out[1] * -Math.cos(yaw) > 0.25;
}

export function clipBoxToHeight(b: BuildBox, maxZ: number): BuildBox | null {
  if (b.z >= maxZ) return null;
  return { x: b.x, y: b.y, z: b.z, dx: b.dx, dy: b.dy, dz: Math.min(b.dz, maxZ - b.z) };
}

function pushBox(buf: SceneBuffers, b: BuildBox, c: Color3, alpha: number, mat: number): void {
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

function pushWire(buf: SceneBuffers, b: BuildBox, c: Color3, alpha: number, dashed = false): void {
  for (const [i0, i1] of EDGES) {
    const a = corner(b, i0);
    const e = corner(b, i1);
    if (dashed) {
      pushDashedEdge(buf, a, e, c, alpha);
    } else {
      buf.lines.push(a[0], a[1], a[2], 0, 0, 1, c[0], c[1], c[2], alpha, 9);
      buf.lines.push(e[0], e[1], e[2], 0, 0, 1, c[0], c[1], c[2], alpha, 9);
    }
  }
}

function stirrupBox(b: BuildBox, kind: BuildPart['kind'], offset: number): BuildBox {
  const isBeamX = kind === 'beam' && b.dx > b.dy;
  const isBeamY = kind === 'beam' && b.dy >= b.dx;
  if (isBeamX) {
    return {
      x: b.x + offset,
      y: b.y + 35,
      z: b.z + 35,
      dx: 14,
      dy: Math.max(10, b.dy - 70),
      dz: Math.max(10, b.dz - 70),
    };
  }
  if (isBeamY) {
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

function pushSteelBars(buf: SceneBuffers, part: BuildPart, b: BuildBox): void {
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
  for (let a = 80; a < len; a += 300) {
    pushWire(buf, stirrupBox(b, part.kind, a), c, 1);
  }
}

function mepColor(part: BuildPart): Color3 {
  if (part.kind === 'light-circuit' || part.kind === 'distribution-board') {
    return MODEL_COLORS.elLight;
  }
  if (part.kind === 'power-circuit') return MODEL_COLORS.elPower;
  if (part.kind === 'ac-circuit') return MODEL_COLORS.elAc;
  if (part.kind === 'cold-water' || part.kind === 'tank') return MODEL_COLORS.plCold;
  if (part.kind === 'hot-water') return MODEL_COLORS.plHot;
  return MODEL_COLORS.plWaste;
}

function isPartHidden(part: BuildPart, opts: SceneBuildOptions): boolean {
  if (part.id === opts.selectedId || opts.zone === 'all' || opts.zone === '-1') return false;
  if (opts.trade === 'structure') return false;
  return part.kind === 'slab' || (part.kind === 'beam' && part.log.length >= 2);
}

function renderConcretePart(
  buf: SceneBuffers,
  part: BuildPart,
  pd: DrawBoxFn,
  low: number,
  off: boolean,
): void {
  const total = BUILD_PART_STEPS[part.kind].length;
  const done = part.log.length;
  const castStep = part.kind === 'slab' ? 3 : 2;
  for (const b of part.boxes) {
    if (done >= castStep) {
      pd(b, done === total ? MODEL_COLORS.concrete : MODEL_COLORS.wetConcrete, 1, 2);
      continue;
    }
    const clipped = clipBoxToHeight(b, low);
    if (clipped && !off) pushSteelBars(buf, part, clipped);
    const isSlab = part.kind === 'slab';
    pd(isSlab ? { ...b, z: b.z - 30, dz: 26 } : b, MODEL_COLORS.wood, isSlab ? 1 : 0.32, 4);
  }
}

function renderOpeningPart(part: BuildPart, pd: DrawBoxFn): void {
  const leafIdx = part.boxes.length - 1;
  const done = part.log.length;
  const isWin = part.kind === 'window';
  part.boxes.forEach((b, idx) => {
    if (idx < leafIdx) {
      pd(b, MODEL_COLORS.door, 1, 0);
    } else if (done >= 2) {
      pd(b, isWin ? MODEL_COLORS.glass : MODEL_COLORS.door, isWin ? 0.5 : 1, isWin ? 0 : 4);
    }
  });
}

function renderWallPart(part: BuildPart, pd: DrawBoxFn, trade: '' | BuildTrade): void {
  const done = part.log.length;
  const alpha = trade === 'electrical' || trade === 'plumbing' ? 0.16 : 1;
  const color =
    done === 1 ? MODEL_COLORS.brick : done === 2 ? MODEL_COLORS.plaster : MODEL_COLORS.paint;
  const mat = done === 1 ? 1 : done === 2 ? 2 : 0;
  for (const b of part.boxes) pd(b, color, alpha, mat);
}

function renderMepPart(part: BuildPart, pd: DrawBoxFn, opts: SceneBuildOptions): void {
  const total = BUILD_PART_STEPS[part.kind].length;
  const trade = BUILD_PART_TRADE[part.kind];
  const isBuried =
    opts.trade !== trade &&
    part.id !== opts.selectedId &&
    part.log.length >= total &&
    opts.zone !== 'all';
  if (isBuried && part.level !== 2) return;
  const col = mepColor(part);
  for (const b of part.boxes) pd(b, col, 1, 0);
}

function renderPartReal(
  buf: SceneBuffers,
  part: BuildPart,
  pd: DrawBoxFn,
  low: number,
  off: boolean,
  opts: SceneBuildOptions,
): void {
  const k = part.kind;
  if (k === 'footing' || k === 'column' || k === 'beam' || k === 'slab') {
    renderConcretePart(buf, part, pd, low, off);
    return;
  }
  if (k === 'wall') {
    renderWallPart(part, pd, opts.trade);
    return;
  }
  if (k === 'floor') {
    const done = part.log.length;
    for (const b of part.boxes) {
      pd(b, done >= 2 ? MODEL_COLORS.tile : MODEL_COLORS.screed, 1, done >= 2 ? 3 : 2);
    }
    return;
  }
  if (k === 'door' || k === 'window') {
    renderOpeningPart(part, pd);
    return;
  }
  renderMepPart(part, pd, opts);
}

function pushGroundSlab(buf: SceneBuffers, zone: ModelZone, dark: boolean): void {
  const groundZ = zone === '1' || zone === '2' ? Number(zone) * FH - 1 : -1;
  if (groundZ < 0) {
    pushBox(
      buf,
      { x: -2600, y: -2600, z: -60 - (zone === '-1' ? 1300 : 0), dx: 12700, dy: 13700, dz: 50 },
      dark ? MODEL_COLORS.groundDark : MODEL_COLORS.groundLight,
      1,
      0,
    );
    return;
  }
  pushBox(
    buf,
    { x: -115, y: -115, z: groundZ - 124, dx: 7730, dy: 8730, dz: 120 },
    MODEL_COLORS.concrete,
    1,
    2,
  );
}

function wireColorFor(part: BuildPart, isSelected: boolean): Color3 {
  if (isSelected) return MODEL_COLORS.selected;
  return part.confirmed ? MODEL_COLORS.pending : MODEL_COLORS.unconfirmed;
}

function renderWirePart(
  buf: SceneBuffers,
  part: BuildPart,
  low: number,
  isSelected: boolean,
  off: boolean,
  statusLook: boolean,
): void {
  const dashed = !part.confirmed;
  const lineCol = wireColorFor(part, isSelected);
  const lineAlpha = isSelected ? 1 : off ? 0.25 : 0.85;
  const fillAlpha = off ? 0.04 : 0.1;
  const fill = isSelected || statusLook || dashed;
  for (const b0 of part.boxes) {
    const b = clipBoxToHeight(b0, low);
    if (!b) continue;
    pushWire(buf, b, lineCol, lineAlpha, dashed);
    if (fill) pushBox(buf, b, lineCol, fillAlpha, 9);
  }
}

function renderStatusPart(part: BuildPart, pd: DrawBoxFn): void {
  const total = BUILD_PART_STEPS[part.kind].length;
  const done = part.log.length;
  const col = done >= total ? MODEL_COLORS.done : MODEL_COLORS.running;
  const isOpening = part.kind === 'door' || part.kind === 'window';
  part.boxes.forEach((b, idx) => {
    const skipLeaf = isOpening && idx === part.boxes.length - 1 && done < total;
    if (!skipLeaf) pd(b, col, 1, 0);
  });
}

function renderSinglePart(buf: SceneBuffers, part: BuildPart, opts: SceneBuildOptions): void {
  if (!part.boxes.length || isPartHidden(part, opts)) return;
  const isSelected = part.id === opts.selectedId;
  const off = Boolean(opts.trade && BUILD_PART_TRADE[part.kind] !== opts.trade);
  const low = isWallCutLow(part, opts.zone, opts.yaw)
    ? part.level * FH + 900 + (part.level === 2 ? -600 : 0)
    : 1e9;
  if (!part.confirmed || part.log.length === 0) {
    renderWirePart(buf, part, low, isSelected, off, opts.statusLook);
    return;
  }
  const pd: DrawBoxFn = (b0, c, a, m) => {
    const b = clipBoxToHeight(b0, low);
    if (!b) return;
    pushBox(buf, b, c, off ? Math.min(a, 0.1) : a, m);
    if (isSelected) pushWire(buf, b, MODEL_COLORS.selected, 1);
  };
  if (opts.statusLook) renderStatusPart(part, pd);
  else renderPartReal(buf, part, pd, low, off, opts);
}

export function buildSceneBuffers(opts: SceneBuildOptions): SceneBuffers {
  const buf: SceneBuffers = { opaque: [], transparent: [], lines: [] };
  pushGroundSlab(buf, opts.zone, opts.dark);
  for (const part of opts.parts) renderSinglePart(buf, part, opts);
  return buf;
}

function rayHitBoxDistance(b: BuildBox, pad: number, eye: Vec3, dir: Vec3): number | null {
  let lo = 0;
  let hi = 1e9;
  const mins = [b.x - pad, b.y - pad, b.z - pad];
  const maxs = [b.x + b.dx + pad, b.y + b.dy + pad, b.z + b.dz + pad];
  for (let i = 0; i < 3; i += 1) {
    const v = dir[i] || 1e-9;
    let a1 = (mins[i] - eye[i]) / v;
    let a2 = (maxs[i] - eye[i]) / v;
    if (a1 > a2) [a1, a2] = [a2, a1];
    lo = Math.max(lo, a1);
    hi = Math.min(hi, a2);
  }
  return lo < hi ? lo : null;
}

function scorePartHit(
  part: BuildPart,
  zone: ModelZone,
  yaw: number,
  eye: Vec3,
  dir: Vec3,
): number | null {
  const trade = BUILD_PART_TRADE[part.kind];
  const thin = trade === 'electrical' || trade === 'plumbing';
  const pad = thin ? 70 : 0;
  const bias = (part.log.length === 0 ? 2500 : 0) - (thin ? 600 : 0);
  const low = isWallCutLow(part, zone, yaw) ? part.level * FH + 900 : 1e9;
  let best = Number.POSITIVE_INFINITY;
  for (const b0 of part.boxes) {
    const c = clipBoxToHeight(b0, low);
    const dist = c ? rayHitBoxDistance(c, pad, eye, dir) : null;
    if (dist !== null) best = Math.min(best, dist + bias);
  }
  return Number.isFinite(best) ? best : null;
}

export function pickPartAtRay(opts: {
  parts: BuildPart[];
  zone: ModelZone;
  trade: '' | BuildTrade;
  selectedId: string;
  yaw: number;
  eye: Vec3;
  dir: Vec3;
}): BuildPart | null {
  let hit: BuildPart | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const part of opts.parts) {
    if (opts.trade && BUILD_PART_TRADE[part.kind] !== opts.trade) continue;
    if (isPartHidden(part, { ...opts, statusLook: false, dark: false })) continue;
    const score = scorePartHit(part, opts.zone, opts.yaw, opts.eye, opts.dir);
    if (score !== null && score < bestDist) {
      bestDist = score;
      hit = part;
    }
  }
  return hit;
}
