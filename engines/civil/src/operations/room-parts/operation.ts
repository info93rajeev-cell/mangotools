import { defineOperation, err, ok, warning } from '@mangotools/core';
import { add, compare, div, mul, round } from '@mangotools/engine-numeric';
import { z } from 'zod';
import { whole } from '../building-part-boxes/grid.ts';
import { input, kinds, output, type Part, type Room } from './schema.ts';

const marks = [
  'Floor',
  'Light',
  'Power',
  'AC',
  'DB',
  'Earth',
  'Cold water',
  'Hot water',
  'Waste',
  'Soil',
  'Vent',
  'Rainwater',
  'Tank',
];
// Relative positions distinguish trades in the viewer. They are not physical specifications.
function slice(length: string, fraction: string) {
  const v = round(mul(length, fraction), 0);
  return compare(v, '1') < 0 ? '1' : v;
}
function schematic(r: Room, i: number) {
  const { box: b, storeyHeightMm: h } = r;
  const [x, y, z, w, d] = [b.x, b.y, b.z, b.dx, b.dy].map(String);
  if (i === 0) return whole(x, y, z, w, d, slice(h, '0.006'));
  const alongX = r.walls.some((wall) =>
    wall.boxes.some((box) => compare(String(box.dx), String(box.dy)) >= 0),
  );
  const span = alongX ? w : d,
    depth = alongX ? d : w;
  const start = round(div(mul(span, String(i)), '14'), 0);
  const across = slice(depth, i <= 5 ? '0.12' : '0.84');
  const a = add(alongX ? x : y, start),
    c = add(alongX ? y : x, across);
  const base = add(z, slice(h, i <= 5 ? '0.45' : '0.05'));
  const width = slice(span, '0.04'),
    thick = slice(depth, '0.03'),
    height = slice(h, '0.42');
  return alongX ? whole(a, c, base, width, thick, height) : whole(c, a, base, thick, width, height);
}
function build(r: Room, c: Room['choices'][number]): Part | undefined {
  const i = kinds.indexOf(c.kind);
  const box = schematic(r, i);
  if (typeof box === 'string') return;
  return {
    id: `work:${r.id}:${c.kind}`,
    kind: c.kind,
    mark: `${marks[i]} · ${r.name.slice(0, 32)} · ${r.level}`,
    roomIds: [r.id],
    level: r.level,
    confirmed: true,
    schematic: true,
    boxes: [box],
    ...(c.facts && { facts: c.facts }),
    log: [],
  };
}
export const roomParts = defineOperation({
  id: 'civil.building.room-parts',
  major: 1,
  title: 'Room work',
  summary: 'Schematic positions for explicitly chosen room work only.',
  input,
  output,
  params: z.strictObject({}),
  errors: ['CIVIL_ROOM_POSITION'],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run({ rooms }) {
    const parts: Part[] = [];
    for (const room of rooms) {
      for (const choice of room.choices) {
        const part = build(room, choice);
        if (!part) return err('CIVIL_ROOM_POSITION');
        parts.push(part);
      }
    }
    const working = parts.map((p, i) => ({
      ref: `parts.${i}`,
      formulaKey: 'building.roomWork',
      variables: { kind: p.kind },
      result: 'schematic',
    }));
    const codes = [
      'CIVIL_ESTIMATION_AID_ONLY',
      'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
      'CIVIL_LOCAL_PRACTICE_VARIES',
      'CIVIL_NOT_PROFESSIONAL_REPLACEMENT',
    ];
    return ok(
      { parts, working },
      codes.map((c) => warning(c)),
    );
  },
});
