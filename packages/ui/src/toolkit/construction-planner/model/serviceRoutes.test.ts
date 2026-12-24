import type { BuildModel, BuildPart, BuildPartKind } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { hasPipeRoutes, pipeCornerOf, withServiceRoutes } from './serviceRoutes.ts';

const room = (id: string, level: number, x: number, y: number) => ({
  id,
  name: id,
  level,
  box: { x, y, z: level * 3000, dx: 3000, dy: 3000, dz: 3000 },
});
const rooms = [0, 1].flatMap((level) => [
  room(`a${level}`, level, 0, 0),
  room(`b${level}`, level, 3000, 0),
  room(`c${level}`, level, 0, 3000),
  room(`d${level}`, level, 3000, 3000),
]);
const work = (kind: BuildPartKind, roomId: string, level: number): BuildPart => ({
  id: `work:${roomId}:${kind}`,
  mark: kind,
  kind,
  level,
  roomIds: [roomId],
  schematic: true,
  boxes: [{ x: 1, y: 1, z: 1, dx: 1, dy: 1, dz: 1 }],
  confirmed: true,
  log: [],
});
const model: BuildModel = {
  rooms,
  parts: [
    work('soil', 'd0', 0),
    work('soil', 'd1', 1),
    work('cold-water', 'd1', 1),
    work('vent', 'd1', 1),
    work('light-circuit', 'a0', 0),
    work('chamber', 'place:outside', 0),
    work('tank', 'place:roof', 2),
  ],
};
const boxes = (m: BuildModel, id: string) => m.parts.find((p) => p.id === id)?.boxes ?? [];
/** The tall piece of a part. */
const stack = (m: BuildModel, id: string) =>
  [...boxes(m, id)].sort((a, b) => b.dz - a.dz)[0] ?? { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

describe('usual ways of pipes and wires', () => {
  const drawn = withServiceRoutes(model);

  it('comes down at the corner nearest to the wet rooms, in one line through the floors', () => {
    expect(pipeCornerOf(model)).toBe(3);
    const [low, high] = [stack(drawn, 'work:d0:soil'), stack(drawn, 'work:d1:soil')];
    expect([high.x, high.y]).toEqual([low.x, low.y]);
    expect(low.x).toBeGreaterThan(6000);
    // The upper piece ends where the lower one begins, so the stack has no gap.
    expect(high.z).toBeLessThanOrEqual(low.z + low.dz);
    expect(low.z).toBeLessThan(0);
  });

  it('lets a drain fall towards its stack and lifts the vent above the roof', () => {
    const [, first, second] = boxes(drawn, 'work:d1:soil');
    expect(second?.z).toBeLessThan(first?.z ?? 0);
    const vent = stack(drawn, 'work:d1:vent');
    expect(vent.z + vent.dz).toBeGreaterThan(6000);
  });

  it('follows the corner a person chose', () => {
    const chosen = { ...model, pipeCorner: 0 as const };
    expect(stack(withServiceRoutes(chosen), 'work:d0:soil').x).toBeLessThan(0);
    expect(hasPipeRoutes(model)).toBe(true);
  });

  it('places the tank on the roof and the chamber outside in the ground', () => {
    expect(boxes(drawn, 'work:place:roof:tank')[0]?.z).toBeGreaterThan(6000);
    expect(boxes(drawn, 'work:place:outside:chamber')[0]?.z).toBeLessThan(0);
  });

  it('keeps wires off the wall with the water pipes', () => {
    const wall = boxes(drawn, 'work:a0:light-circuit')[0];
    expect(wall?.y).toBeLessThan(400);
  });

  it('leaves drawn parts and houses without a picture alone', () => {
    const real = { ...work('soil', 'd0', 0), schematic: undefined };
    const sheet = { rooms, parts: [real] };
    expect(withServiceRoutes(sheet)).toBe(sheet);
    const typed = { rooms: [{ id: 'k', name: 'k', level: 0 }], parts: [work('soil', 'k', 0)] };
    expect(withServiceRoutes(typed)).toBe(typed);
  });
});
