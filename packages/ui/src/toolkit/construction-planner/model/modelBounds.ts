/** Where the house really is, taken from its own parts. No house size is assumed anywhere. */
import type { BuildBox, BuildPart, BuildRoom } from '@mangotools/runtime';
import type { Vec3 } from './modelPrimitives.ts';
import type { ModelZone } from './modelStrings.ts';

export interface Bounds {
  min: Vec3;
  max: Vec3;
}

const EDGE_MM = 300;
/** Used only while a project has no positioned part. */
const EMPTY: Bounds = { min: [0, 0, 0], max: [8000, 8000, 3000] };

function boundsOf(boxes: readonly BuildBox[]): Bounds | null {
  if (!boxes.length) return null;
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const b of boxes) {
    const low = [b.x, b.y, b.z];
    const high = [b.x + b.dx, b.y + b.dy, b.z + b.dz];
    for (let i = 0; i < 3; i += 1) {
      min[i] = Math.min(min[i], low[i]);
      max[i] = Math.max(max[i], high[i]);
    }
  }
  return { min, max };
}

const boxesOf = (parts: readonly BuildPart[]) => parts.flatMap((part) => part.boxes);

/** Walls and columns give the outline. A slab can overhang and a footing can stick out. */
export function houseBounds(parts: readonly BuildPart[]): Bounds {
  const outline = parts.filter((part) => part.kind === 'wall' || part.kind === 'column');
  return boundsOf(boxesOf(outline)) ?? boundsOf(boxesOf(parts)) ?? EMPTY;
}

/** Height at which people stand on this level. */
export function levelBase(parts: readonly BuildPart[], level: number): number {
  const standing = parts.filter(
    (part) => part.level === level && (part.kind === 'wall' || part.kind === 'column'),
  );
  const own =
    boundsOf(boxesOf(standing)) ?? boundsOf(boxesOf(parts.filter((p) => p.level === level)));
  return own ? own.min[2] : 0;
}

/** The outward direction of a wall, door or window on the edge of the house. */
export function outwardFace(part: BuildPart, house: Bounds): [number, number] | null {
  if (part.kind !== 'wall' && part.kind !== 'door' && part.kind !== 'window') return null;
  const own = boundsOf(part.boxes);
  if (!own) return null;
  const alongX = own.max[0] - own.min[0] >= own.max[1] - own.min[1];
  const axis = alongX ? 1 : 0;
  const middle = (own.min[axis] + own.max[axis]) / 2;
  const side = middle - house.min[axis] < EDGE_MM ? -1 : house.max[axis] - middle < EDGE_MM ? 1 : 0;
  if (!side) return null;
  return alongX ? [0, side] : [side, 0];
}

export interface HomeView {
  mid: Vec3;
  dist: number;
  pitch: number;
}

/** A camera that shows all of the chosen floor or room, for a house of any size. */
export function homeView(
  parts: readonly BuildPart[],
  rooms: readonly BuildRoom[],
  zone: ModelZone,
  roomId: string,
): HomeView {
  const house = houseBounds(parts);
  const room = rooms.find((item) => item.id === roomId);
  const inRoom = parts.filter((part) => part.roomIds.includes(roomId) && part.kind !== 'slab');
  const area = (room && (boundsOf(room.box ? [room.box] : boxesOf(inRoom)) ?? house)) || house;
  const size = Math.hypot(area.max[0] - area.min[0], area.max[1] - area.min[1]);
  const centre = [(area.min[0] + area.max[0]) / 2, (area.min[1] + area.max[1]) / 2];
  if (zone === 'all' && !room) {
    const height = house.max[2] - house.min[2];
    return {
      mid: [centre[0], centre[1], house.min[2] + height * 0.45],
      dist: Math.max(6000, Math.hypot(size, height) * 1.75),
      pitch: 0.38,
    };
  }
  const base = levelBase(parts, room?.level ?? Number(zone));
  return {
    mid: [centre[0], centre[1], base + 700],
    dist: Math.max(4500, size * (room ? 1.85 : 1.46)),
    pitch: 0.78,
  };
}
