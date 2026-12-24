/** Pure 3D scene buffer builder and ray-picker (no WebGL dependency). */
import {
  BUILD_PART_STEPS,
  BUILD_PART_TRADE,
  type BuildBox,
  type BuildPart,
  type BuildTrade,
} from '@mangotools/runtime';
import { type Bounds, outwardFace } from './modelBounds.ts';
import {
  type Color3,
  MODEL_COLORS,
  pushBox,
  pushSteelBars,
  pushWire,
  type SceneBuffers,
  type Vec3,
} from './modelPrimitives.ts';
import type { ModelZone } from './modelStrings.ts';

export type { Color3, SceneBuffers, Vec3 };
export { MODEL_COLORS };

/** Walls between the viewer and the rooms are drawn only this high. */
const LOW_WALL_MM = 900;

export interface SceneView {
  zone: ModelZone;
  /** Set when one room is chosen. */
  roomId: string;
  yaw: number;
  house: Bounds;
  /** Standing height of the chosen floor. */
  floorZ: number;
}

export interface SceneBuildOptions extends SceneView {
  parts: BuildPart[];
  trade: '' | BuildTrade;
  selectedId: string;
  statusLook: boolean;
  dark: boolean;
}

type DrawBoxFn = (b: BuildBox, c: Color3, a: number, m: number) => void;

function parseOutVector(out: string | undefined): [number, number] | null {
  if (!out) return null;
  const [x, y] = out.split(',').map(Number);
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
}

export function isWallCutLow(
  part: BuildPart,
  zone: ModelZone,
  yaw: number,
  house: Bounds,
): boolean {
  const out = parseOutVector(part.facts?.out) ?? outwardFace(part, house);
  if (!out || zone === 'all' || zone === '-1') return false;
  return out[0] * -Math.sin(yaw) + out[1] * -Math.cos(yaw) > 0.25;
}

export function clipBoxToHeight(b: BuildBox, maxZ: number): BuildBox | null {
  if (b.z >= maxZ) return null;
  return { x: b.x, y: b.y, z: b.z, dx: b.dx, dy: b.dy, dz: Math.min(b.dz, maxZ - b.z) };
}

const WATER_COLORS: Partial<Record<BuildPart['kind'], Color3>> = {
  'cold-water': MODEL_COLORS.plCold,
  'hot-water': MODEL_COLORS.plHot,
  soil: MODEL_COLORS.plSoil,
  vent: MODEL_COLORS.plVent,
  rainwater: MODEL_COLORS.plRain,
  tank: MODEL_COLORS.plTank,
};

function mepColor(part: BuildPart): Color3 {
  if (part.kind === 'light-circuit' || part.kind === 'distribution-board') {
    return MODEL_COLORS.elLight;
  }
  if (part.kind === 'power-circuit') return MODEL_COLORS.elPower;
  if (part.kind === 'ac-circuit') return MODEL_COLORS.elAc;
  return WATER_COLORS[part.kind] ?? MODEL_COLORS.plWaste;
}

function isPartHidden(part: BuildPart, opts: SceneBuildOptions): boolean {
  const wholeHouse = opts.zone === 'all' && !opts.roomId;
  if (part.id === opts.selectedId || wholeHouse || opts.zone === '-1') return false;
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
  const isWin = part.kind === 'window';
  part.boxes.forEach((b, idx) => {
    if (idx < leafIdx) pd(b, MODEL_COLORS.door, 1, 0);
    else if (part.log.length >= 2) {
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
    for (const b of part.boxes)
      pd(
        b,
        part.log.length >= 2 ? MODEL_COLORS.tile : MODEL_COLORS.screed,
        1,
        part.log.length >= 2 ? 3 : 2,
      );
    return;
  }
  if (k === 'door' || k === 'window') {
    renderOpeningPart(part, pd);
    return;
  }
  renderMepPart(part, pd, opts);
}

function lowLimit(part: BuildPart, opts: SceneView) {
  return isWallCutLow(part, opts.zone, opts.yaw, opts.house) ? opts.floorZ + LOW_WALL_MM : 1e9;
}

function pushGroundSlab(buf: SceneBuffers, opts: SceneBuildOptions): void {
  const { zone, dark, house } = opts;
  const [x, y] = house.min;
  const dx = Math.round(house.max[0] - x);
  const dy = Math.round(house.max[1] - y);
  if (!(Number(zone) > 0)) {
    pushBox(
      buf,
      {
        x: x - 2600,
        y: y - 2600,
        z: -60 - (zone === '-1' ? 1300 : 0),
        dx: dx + 5200,
        dy: dy + 5200,
        dz: 50,
      },
      dark ? MODEL_COLORS.groundDark : MODEL_COLORS.groundLight,
      1,
      0,
    );
    return;
  }
  pushBox(buf, { x, y, z: opts.floorZ - 125, dx, dy, dz: 120 }, MODEL_COLORS.concrete, 1, 2);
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

function renderSinglePart(buf: SceneBuffers, part: BuildPart, opts: SceneBuildOptions): void {
  if (!part.boxes.length || isPartHidden(part, opts)) return;
  const isSelected = part.id === opts.selectedId;
  const off = Boolean(opts.trade && BUILD_PART_TRADE[part.kind] !== opts.trade);
  const low = lowLimit(part, opts);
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
  if (opts.statusLook) {
    const total = BUILD_PART_STEPS[part.kind].length;
    const col = part.log.length >= total ? MODEL_COLORS.done : MODEL_COLORS.running;
    const isOpening = part.kind === 'door' || part.kind === 'window';
    part.boxes.forEach((b, idx) => {
      if (!(isOpening && idx === part.boxes.length - 1 && part.log.length < total))
        pd(b, col, 1, 0);
    });
    return;
  }
  renderPartReal(buf, part, pd, low, off, opts);
}

export function buildSceneBuffers(opts: SceneBuildOptions): SceneBuffers {
  const buf: SceneBuffers = { opaque: [], transparent: [], lines: [] };
  pushGroundSlab(buf, opts);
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

function scorePartHit(part: BuildPart, opts: SceneView, eye: Vec3, dir: Vec3): number | null {
  const trade = BUILD_PART_TRADE[part.kind];
  const thin = trade === 'electrical' || trade === 'plumbing';
  const bias = (part.log.length === 0 ? 2500 : 0) - (thin ? 600 : 0);
  const low = lowLimit(part, opts);
  let best = Number.POSITIVE_INFINITY;
  for (const b0 of part.boxes) {
    const c = clipBoxToHeight(b0, low);
    const dist = c ? rayHitBoxDistance(c, thin ? 70 : 0, eye, dir) : null;
    if (dist !== null) best = Math.min(best, dist + bias);
  }
  return Number.isFinite(best) ? best : null;
}

export function pickPartAtRay(
  opts: Omit<SceneBuildOptions, 'statusLook' | 'dark'> & { eye: Vec3; dir: Vec3 },
): BuildPart | null {
  let hit: BuildPart | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const part of opts.parts) {
    if (opts.trade && BUILD_PART_TRADE[part.kind] !== opts.trade) continue;
    if (isPartHidden(part, { ...opts, statusLook: false, dark: false })) continue;
    const score = scorePartHit(part, opts, opts.eye, opts.dir);
    if (score !== null && score < bestDist) {
      bestDist = score;
      hit = part;
    }
  }
  return hit;
}
