import { add, compare, div, mul, sub } from '@mangotools/engine-numeric';
import type { Drawing, Entity, Point } from './schema.ts';

const units = new Map([
  [1, '25.4'],
  [2, '304.8'],
  [3, '1609344'],
  [4, '1'],
  [5, '10'],
  [6, '1000'],
  [7, '1000000'],
  [10, '914.4'],
  [14, '100'],
  [21, div('1200000', '3937')],
] as const);
export function writtenLength(text: string, scale: string | null = null) {
  const ft = /^(\d+(?:\.\d+)?)\s*['′](?:\s*-?\s*(\d+(?:\.\d+)?)\s*["″])?$/.exec(text);
  if (ft) return add(mul(ft[1], '304.8'), mul(ft[2] ?? '0', '25.4'));
  const simple = /^(\d+(?:\.\d+)?)\s*(mm|cm|m|ft|in|")?$/i.exec(text);
  if (!simple) return;
  const factor =
    new Map([
      ['mm', '1'],
      ['cm', '10'],
      ['m', '1000'],
      ['ft', '304.8'],
      ['in', '25.4'],
      ['"', '25.4'],
    ]).get(simple[2]?.toLowerCase()) ?? scale;
  if (factor) return mul(simple[1], factor);
}
export function distance(a: string, b: string) {
  return sub(a, b).replace(/^-/, '');
}
function span(points: Point[]) {
  const [a, b] = points;
  if (!b) return;
  if (a.x === b.x) return distance(a.y, b.y);
  if (a.y === b.y) return distance(a.x, b.x);
}
function aligned(lines: Entity[], at: Point) {
  for (const {
    points: [a, b],
  } of lines) {
    const vertical = a.x === b.x;
    const [along, cross] = vertical ? (['y', 'x'] as const) : (['x', 'y'] as const);
    const length = span([a, b]);
    if (!length || length === '0') continue;
    const mid = div(add(a[along], b[along]), '2');
    if (mid === at[along] && compare(distance(at[cross], a[cross]), div(length, '8')) < 0)
      return length;
  }
}
function reference(entities: Entity[], scale: string | null) {
  const lines = entities.filter((e) => e.kind === 'LINE').slice(0, 300);
  const labels = entities
    .filter((e) => e.kind === 'DIMENSION' || (e.text && /dim|measure/i.test(e.layer)))
    .slice(0, 40);
  for (const e of labels) {
    const writtenMm = writtenLength(e.text?.split(' (')[0].trim() ?? '', scale);
    if (!writtenMm || writtenMm === '0') continue;
    const at = e.points[0];
    const drawingLength =
      e.kind === 'DIMENSION'
        ? (span(e.points) ?? e.measurement)
        : aligned(
            lines.filter((l) => l.layer === e.layer),
            at,
          );
    if (!drawingLength || compare(drawingLength, '0') <= 0) continue;
    const scaledMm = scale ? mul(drawingLength, scale) : null;
    const agrees = scaledMm
      ? compare(distance(scaledMm, writtenMm), mul(writtenMm, '0.02')) <= 0
      : null;
    return { at, drawingLength, writtenMm, scaledMm, agrees };
  }
  return null;
}
export function calibration(insUnits: Drawing['insUnits'], entities: Entity[]) {
  const mmPerUnit = (units as ReadonlyMap<number, string>).get(insUnits ?? 0) ?? null;
  return {
    mmPerUnit,
    dimension: reference(entities, mmPerUnit),
    requiresConfirmation: true as const,
  };
}
