import type { BuildPart, BuildRoom } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { homeView, houseBounds, levelBase, outwardFace } from './modelBounds.ts';
import { isWallCutLow } from './modelGeometry.ts';

function part(id: string, kind: BuildPart['kind'], at: number[], level = 0, rooms = ['living']) {
  const [x, y, z, dx, dy, dz] = at;
  const boxes = [{ x, y, z, dx, dy, dz }];
  return { id, mark: id, kind, level, roomIds: rooms, boxes, confirmed: true, log: [] };
}
// A 35 x 39 ft house that does not start at zero, with a first floor 3200 mm up.
const parts: BuildPart[] = [
  part('front', 'wall', [5000, 2000, 0, 10668, 229, 3048]),
  part('back', 'wall', [5000, 13658, 0, 10668, 229, 3048], 0, ['bed']),
  part('left', 'wall', [5000, 2229, 0, 229, 11429, 3048]),
  part('middle', 'wall', [5229, 6200, 0, 10210, 115, 3048]),
  part('slab', 'slab', [4500, 1500, 3048, 11668, 12887, 152], 0, ['living', 'bed']),
  part('upper', 'wall', [5000, 2000, 3200, 10668, 229, 3048], 1, []),
];
const rooms: BuildRoom[] = [
  {
    id: 'living',
    name: 'Living',
    level: 0,
    box: { x: 8700, y: 2229, z: 0, dx: 6700, dy: 3970, dz: 3048 },
  },
  { id: 'bed', name: 'Bed', level: 0 },
];

describe('3D view of a house of any size and place', () => {
  it('takes the outline from walls and not from the slab overhang', () => {
    const house = houseBounds(parts);
    expect(house.min).toEqual([5000, 2000, 0]);
    expect(house.max).toEqual([15668, 13887, 6248]);
    expect(levelBase(parts, 1)).toBe(3200);
  });

  it('moves the camera when another floor or room is chosen', () => {
    const ground = homeView(parts, rooms, '0', '');
    const upper = homeView(parts, rooms, '1', '');
    const living = homeView(parts, rooms, '0', 'living');
    const whole = homeView(parts, rooms, 'all', '');
    expect(ground.mid.slice(0, 2)).toEqual([10334, 7943.5]);
    expect(upper.mid[2] - ground.mid[2]).toBe(3200);
    expect(living.mid.slice(0, 2)).toEqual([12050, 4214]);
    expect(living.dist).toBeLessThan(ground.dist);
    expect(whole.dist).toBeGreaterThan(ground.dist);
  });

  it('finds the near outer wall without any note about its side', () => {
    const house = houseBounds(parts);
    expect(outwardFace(parts[0], house)).toEqual([0, -1]);
    expect(outwardFace(parts[2], house)).toEqual([-1, 0]);
    expect(outwardFace(parts[3], house)).toBeNull();
    expect(isWallCutLow(parts[0], '0', -0.62, house)).toBe(true);
    expect(isWallCutLow(parts[1], '0', -0.62, house)).toBe(false);
  });

  it('does not fail when nothing has a position yet', () => {
    expect(homeView([], [], '0', '').dist).toBeGreaterThan(0);
  });
});
