/**
 * Draws pipes and wires the way they usually run: down one shaft, along the walls, to the room.
 * It is a picture for finding your way. Nothing is measured or ordered from it, and nothing here
 * is saved. A part drawn from a real sheet keeps its own place.
 */
import type { BuildBox, BuildModel, BuildPart, BuildRoom } from '@mangotools/runtime';
import { BUILD_PART_TRADE } from '@mangotools/runtime';
import { type Bounds, houseBounds, levelBase } from './modelBounds.ts';
import { ROOF_ID } from './roomPlaces.ts';

export const PIPE_CORNERS = [0, 1, 2, 3] as const;
export type PipeCorner = (typeof PIPE_CORNERS)[number];

const DRAINS: readonly string[] = ['soil', 'waste'];
const WET: readonly string[] = ['soil', 'waste', 'vent', 'cold-water', 'hot-water'];
/** Place of each stack beside the others on the outer wall, in mm from the corner. */
const LANE: Readonly<Record<string, number>> = {
  soil: 350,
  waste: 600,
  vent: 850,
  'cold-water': 1100,
  rainwater: 120,
};
const WALL_GAP = 170;
const GROUND = -450;

interface Setting {
  house: Bounds;
  corner: PipeCorner;
  /** Floor height of every level, lowest first, and the top of the house at the end. */
  floors: Map<number, number>;
  top: number;
}

type Pt = readonly [x: number, y: number];

const isRoute = (part: BuildPart) =>
  part.schematic === true &&
  part.roomIds.length === 1 &&
  ['electrical', 'plumbing'].includes(BUILD_PART_TRADE[part.kind]);

/** Straight pieces of one thickness. */
function pen(size: number) {
  const box = (x: number, y: number, z: number, dx: number, dy: number, dz: number): BuildBox => ({
    x: Math.round(x),
    y: Math.round(y),
    z: Math.round(z),
    dx: Math.max(1, Math.round(dx)),
    dy: Math.max(1, Math.round(dy)),
    dz: Math.max(1, Math.round(dz)),
  });
  const half = size / 2;
  return {
    up: ([x, y]: Pt, from: number, to: number) =>
      box(x - half, y - half, Math.min(from, to), size, size, Math.abs(to - from)),
    /** Along x first and then along y, at one height. */
    along: (a: Pt, b: Pt, z: number) => [
      box(Math.min(a[0], b[0]) - half, a[1] - half, z, Math.abs(b[0] - a[0]) + size, size, size),
      box(b[0] - half, Math.min(a[1], b[1]) - half, z, size, Math.abs(b[1] - a[1]) + size, size),
    ],
    block: box,
  };
}

const nearX = (s: Setting) => (s.corner % 2 === 0 ? s.house.min[0] : s.house.max[0]);
const nearY = (s: Setting) => (s.corner < 2 ? s.house.min[1] : s.house.max[1]);

/** Where one stack stands, just outside the wall beside the chosen corner. */
function stackAt(s: Setting, kind: string): Pt {
  const outX = s.corner % 2 === 0 ? -WALL_GAP : WALL_GAP;
  const inY = s.corner < 2 ? 1 : -1;
  return [nearX(s) + outX, nearY(s) + inY * (LANE[kind] ?? 350)];
}

function pipeSize(part: BuildPart, usual: number): number {
  const typed = Number(/\d+/.exec(part.facts?.pipe ?? '')?.[0] ?? usual);
  return Math.min(200, Math.max(36, typed));
}

/** The wall of a room that looks to the shaft, and the point where taps and drains stand. */
function wetWall(s: Setting, box: BuildBox): { y: number; tap: Pt } {
  const y = s.corner < 2 ? box.y + WALL_GAP : box.y + box.dy - WALL_GAP;
  const far = s.corner % 2 === 0 ? 0.7 : 0.3;
  return { y, tap: [box.x + box.dx * far, y] };
}

function drain(s: Setting, part: BuildPart, box: BuildBox): BuildBox[] {
  const p = pen(pipeSize(part, part.kind === 'soil' ? 110 : 75));
  const stack = stackAt(s, part.kind);
  const { tap } = wetWall(s, box);
  const shift: Pt = part.kind === 'soil' ? tap : [tap[0] + 260, tap[1]];
  const below = s.floors.get(part.level - 1) ?? GROUND;
  const [first, second] = p.along(shift, stack, box.z + 40);
  // The second piece lies lower, because water has to run to the stack.
  return [
    p.up(shift, box.z + 40, box.z + (part.kind === 'soil' ? 220 : 450)),
    first,
    { ...second, z: second.z - 30 },
    p.up(stack, below, box.z + 60),
  ];
}

function vent(s: Setting, part: BuildPart, box: BuildBox): BuildBox[] {
  const p = pen(pipeSize(part, 50));
  const stack = stackAt(s, 'vent');
  const above = s.floors.get(part.level + 1);
  return [
    ...p.along(wetWall(s, box).tap, stack, box.z + 2300),
    p.up(stack, box.z + 60, above ?? s.top + 900),
  ];
}

function coldWater(s: Setting, part: BuildPart, box: BuildBox): BuildBox[] {
  const p = pen(pipeSize(part, 36));
  const stack = stackAt(s, 'cold-water');
  const { tap } = wetWall(s, box);
  const above = s.floors.get(part.level + 1) ?? s.top;
  return [
    p.up(stack, box.z + 600, above + 600),
    ...p.along(tap, stack, box.z + 600),
    p.up(tap, box.z + 600, box.z + 1050),
  ];
}

function hotWater(s: Setting, part: BuildPart, box: BuildBox): BuildBox[] {
  const p = pen(pipeSize(part, 36));
  const { tap, y } = wetWall(s, box);
  const geyser: Pt = [box.x + box.dx / 2, y];
  return [
    p.up(geyser, box.z + 750, box.z + 2050),
    p.along(geyser, [tap[0], y], box.z + 750)[0],
    p.up([tap[0], y], box.z + 750, box.z + 1050),
  ];
}

/** Rain comes down outside, at the corner of the house nearest to the room. */
function rain(s: Setting, part: BuildPart, box: BuildBox): BuildBox[] {
  const p = pen(pipeSize(part, 110));
  const left = box.x + box.dx / 2 < (s.house.min[0] + s.house.max[0]) / 2;
  const front = box.y + box.dy / 2 < (s.house.min[1] + s.house.max[1]) / 2;
  const x = left ? s.house.min[0] - WALL_GAP : s.house.max[0] + WALL_GAP;
  const y = front ? s.house.min[1] + LANE.rainwater : s.house.max[1] - LANE.rainwater;
  const foot = s.floors.get(part.level - 1) ?? 100;
  const out = left ? x - 500 : x + 500;
  const pipe = p.up([x, y], foot, s.floors.get(part.level + 1) ?? s.top);
  return part.level > 0 ? [pipe] : [pipe, p.along([x, y], [out, y], 100)[0]];
}

function wires(s: Setting, part: BuildPart, box: BuildBox): BuildBox[] {
  const p = pen(36);
  const n = Number(part.id.split(':').at(-1)) || 1;
  // Wires keep to the wall that has no water pipes.
  const y = s.corner < 2 ? box.y + box.dy - 150 : box.y + 150;
  const inward = s.corner < 2 ? -1 : 1;
  const x0 = box.x + 180 + (n - 1) * 90;
  const roof = box.z + box.dz - 200;
  const middle: Pt = [box.x + box.dx / 2, box.y + box.dy / 2 + (n - 1) * 200];
  if (part.kind === 'light-circuit')
    return [p.up([x0, y], box.z + 1200, roof), ...p.along([x0, y], middle, roof)];
  if (part.kind === 'ac-circuit') {
    const x = box.x + box.dx - 180 - (n - 1) * 90;
    return [p.up([x, y], box.z + 2200, roof), p.along([x0, y], [x, y], roof)[0]];
  }
  // A heavy load such as a geyser has its point high. A plain socket sits low.
  const high = part.facts?.name ? 1500 : 300;
  const end = box.x + box.dx - 500 - (n - 1) * 350;
  const row = y + inward * (n - 1) * 60;
  return [
    p.up([x0 + 60, row], box.z + Math.min(high, 1200), roof),
    p.along([x0 + 60, row], [end, row], box.z + high)[0],
  ];
}

function boardOrEarth(s: Setting, part: BuildPart, box: BuildBox): BuildBox[] {
  const p = pen(40);
  const y = s.corner < 2 ? box.y + box.dy - 130 : box.y + 130;
  const x = box.x + box.dx / 2;
  if (part.kind === 'distribution-board')
    return [p.block(x - 220, y - 60, box.z + 1500, 440, 120, 520)];
  const pit: Pt = [x, s.corner < 2 ? s.house.max[1] + 1500 : s.house.min[1] - 1500];
  return [
    p.up([x, y], -300, box.z + 1500),
    p.along([x, y], pit, -300)[1],
    p.block(pit[0] - 200, pit[1] - 200, -700, 400, 400, 720),
  ];
}

/** Tank on the roof above the shaft. Chamber, sewer and the rest on the ground beside it. */
function outsideOrTank(s: Setting, part: BuildPart): BuildBox[] {
  const p = pen(pipeSize(part, 110));
  const [cx, cy] = [nearX(s), nearY(s)];
  const outX = s.corner % 2 === 0 ? -1 : 1;
  const outY = s.corner < 2 ? -1 : 1;
  const at = (x: number, y: number, z: number, size: readonly [number, number, number]) =>
    p.block(x - size[0] / 2, y - size[1] / 2, z, ...size);
  const chamber: Pt = [cx + outX * 700, cy - outY * 350];
  const end: Pt = [cx + outX * 700, cy + outY * 900];
  switch (part.kind) {
    case 'tank':
      return [at(cx - outX * 1000, cy - outY * 1000, s.top + 300, [1100, 1100, 1100])];
    case 'chamber':
      return [at(...chamber, -600, [500, 500, 620])];
    case 'sewer-line':
      return [p.along(chamber, end, -520)[1]];
    case 'septic-tank':
      return [at(end[0], end[1] + outY * 800, -1500, [1300, 1600, 1520])];
    case 'sump':
      return [at(cx - outX * 1700, cy + outY * 1000, -1300, [1500, 1300, 1320])];
    default:
      return [at(cx - outX * 1700, cy + outY * 1900, 0, [350, 250, 300])];
  }
}

function drawRoom(s: Setting, part: BuildPart, box: BuildBox): BuildBox[] {
  if (DRAINS.includes(part.kind)) return drain(s, part, box);
  if (part.kind === 'vent') return vent(s, part, box);
  if (part.kind === 'cold-water') return coldWater(s, part, box);
  if (part.kind === 'hot-water') return hotWater(s, part, box);
  if (part.kind === 'rainwater') return rain(s, part, box);
  if (part.kind === 'distribution-board' || part.kind === 'earthing')
    return boardOrEarth(s, part, box);
  if (BUILD_PART_TRADE[part.kind] === 'electrical') return wires(s, part, box);
  return outsideOrTank(s, part);
}

/** Without a choice the shaft stands at the corner nearest to the rooms with water. */
function usualCorner(house: Bounds, wet: readonly BuildBox[]): PipeCorner {
  if (!wet.length) return 0;
  const middle = (axis: 'x' | 'y', size: 'dx' | 'dy') =>
    wet.reduce((sum, box) => sum + box[axis] + box[size] / 2, 0) / wet.length;
  const right = middle('x', 'dx') > (house.min[0] + house.max[0]) / 2;
  const back = middle('y', 'dy') > (house.min[1] + house.max[1]) / 2;
  return ((right ? 1 : 0) + (back ? 2 : 0)) as PipeCorner;
}

const topOf = (boxes: readonly BuildBox[]) => Math.max(...boxes.map((box) => box.z + box.dz));

function setting(model: BuildModel): Setting | null {
  const placed = model.rooms.filter((room): room is BuildRoom & { box: BuildBox } => !!room.box);
  if (!placed.length) return null;
  const solid = model.parts.filter((part) => part.kind === 'wall' || part.kind === 'column');
  const slabs = model.parts.filter((part) => part.kind === 'slab').flatMap((part) => part.boxes);
  const outline = solid.some((part) => part.boxes.length)
    ? solid
    : placed.map((room) => ({ boxes: [room.box], kind: 'wall' }) as unknown as BuildPart);
  const house = houseBounds(outline);
  const floors = new Map<number, number>();
  for (const { level, box } of placed) {
    floors.set(level, Math.min(floors.get(level) ?? Number.POSITIVE_INFINITY, box.z));
  }
  // A floor can stand in the model before its rooms are drawn.
  for (const { level } of solid) {
    if (level >= 0 && !floors.has(level)) floors.set(level, levelBase(solid, level));
  }
  const wetRooms = new Set(
    model.parts.filter((p) => WET.includes(p.kind)).flatMap((p) => p.roomIds),
  );
  const wet = placed.filter((room) => wetRooms.has(room.id)).map((room) => room.box);
  return {
    house,
    floors,
    corner: model.pipeCorner ?? usualCorner(house, wet),
    top: topOf([...placed.map(({ box }) => box), ...slabs]),
  };
}

/** True when the picture has pipes whose corner a person can choose. */
export function hasPipeRoutes(model: BuildModel): boolean {
  return (
    model.rooms.some((room) => room.box) &&
    model.parts.some((part) => isRoute(part) && BUILD_PART_TRADE[part.kind] === 'plumbing')
  );
}

/** The corner in use, chosen or usual. */
export const pipeCornerOf = (model: BuildModel): PipeCorner => setting(model)?.corner ?? 0;

/** The same model with pipes and wires drawn along their usual way. Only for the 3D picture. */
export function withServiceRoutes(model: BuildModel): BuildModel {
  if (!model.parts.some(isRoute)) return model;
  const s = setting(model);
  if (!s) return model;
  const rooms = new Map(model.rooms.map((room) => [room.id, room.box]));
  const parts = model.parts.map((part) => {
    if (!isRoute(part)) return part;
    const box = rooms.get(part.roomIds[0] ?? '');
    if (box) return { ...part, boxes: drawRoom(s, part, box) };
    // The roof and the outside have no room box of their own, but the house shows where they are.
    const outside = part.roomIds[0] === ROOF_ID ? part.kind === 'tank' : isOutside(part);
    return outside ? { ...part, boxes: outsideOrTank(s, part) } : part;
  });
  return { ...model, parts };
}

const isOutside = (part: BuildPart) =>
  ['sump', 'pump', 'chamber', 'sewer-line', 'septic-tank'].includes(part.kind) &&
  part.roomIds[0] === 'place:outside';
