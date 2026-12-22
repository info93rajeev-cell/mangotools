import { defineOperation, err, ok, warning } from '@mangotools/core';
import { div, sub } from '@mangotools/engine-numeric';
import { z } from 'zod';
import { readDxf } from '../dxf-entities/reader.ts';
import { at, extract, type Line, lt, pair, type Scene, suggest } from './lines.ts';
import { build } from './model.ts';
import { type Input, input, output } from './schema.ts';

function stairs(lines: Line[]) {
  const sizes = [];
  for (let i = 0; i + 5 < lines.length; i++) {
    const run = lines.slice(i, i + 6);
    const [x, y] = run;
    if (x.axis !== 'x' || y.axis !== 'y') continue;
    if (
      !run.every(
        (l, j) =>
          l.axis === run[j % 2].axis &&
          (j === 0 ||
            ([l.a, l.b].includes(run[j - 1].k) && [run[j - 1].a, run[j - 1].b].includes(l.k))),
      )
    )
      continue;
    sizes.push({ at: at(x), treadMm: sub(x.b, x.a), riserMm: sub(y.b, y.a) });
    i += 5;
  }
  return sizes;
}
function tooLarge(s: Scene) {
  return (
    s.walls.length > 800 || s.windows.length > 1000 || s.doors.length > 300 || s.texts.length > 500
  );
}
export function plan(i: Input) {
  const d = readDxf(i.text);
  if (typeof d === 'string') return d;
  const suggested = d.layers.map((layer) => ({ layer, role: suggest(layer) }));
  if (!i.layers || !i.area || !i.known || !i.heights)
    return { suggested, rooms: [], parts: [], stairs: [], unread: d.unread };
  const { area, known, heights } = i;
  if (!lt(area.min.x, area.max.x) || !lt(area.min.y, area.max.y)) return 'CIVIL_DXF_AREA';
  if (
    !known.confirmed ||
    !heights.confirmed ||
    !lt('0', known.drawingLength) ||
    !lt('0', known.actualMm)
  )
    return 'CIVIL_DXF_SCALE';
  const scale = div(known.actualMm, known.drawingLength),
    s = extract(d.entities, i, scale, d.unread);
  if (tooLarge(s)) return 'CIVIL_DXF_LIMIT';
  const walls = pair(s);
  if (walls.length > 120) return 'CIVIL_DXF_LIMIT';
  const result = walls.length ? build(walls, s, heights, scale, i.level) : { parts: [], rooms: [] };
  if (!result) return 'CIVIL_DXF_OPENINGS';
  return { ...result, suggested, unread: s.unread, stairs: stairs(s.section) };
}
export const dxfPlan = defineOperation({
  id: 'civil.building.dxf-plan',
  major: 1,
  title: 'Review a DXF floor',
  summary: 'Pair selected wall faces, review clear spaces and cut openings at confirmed heights.',
  input,
  params: z.strictObject({}),
  output,
  errors: [
    'CIVIL_DXF_INVALID',
    'CIVIL_DXF_AREA',
    'CIVIL_DXF_SCALE',
    'CIVIL_DXF_LIMIT',
    'CIVIL_DXF_OPENINGS',
    'CIVIL_DWG_SAVE_AS_ASCII_DXF',
    'CIVIL_BINARY_SAVE_AS_ASCII_DXF',
  ],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run(i) {
    const result = plan(i);
    if (typeof result === 'string') return err(result);
    const working = [
      {
        ref: 'parts',
        formulaKey: 'building.dxfPlan',
        variables: { level: String(i.level) },
        result: String(result.parts.length),
      },
    ];
    const out = output.safeParse({ ...result, working });
    if (!out.success) return err('CIVIL_DXF_LIMIT');
    return ok(
      out.data,
      [
        'CIVIL_ESTIMATION_AID_ONLY',
        'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
        'CIVIL_LOCAL_PRACTICE_VARIES',
        'CIVIL_NOT_PROFESSIONAL_REPLACEMENT',
      ].map((c) => warning(c)),
    );
  },
});
