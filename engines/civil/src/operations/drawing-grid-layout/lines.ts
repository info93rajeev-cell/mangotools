import { scheduleRows } from '../drawing-part-tags/schedule.ts';
import type { Item } from '../drawing-part-tags/schema.ts';
import type { Axis, GridInput, Mark } from './schema.ts';

export const across = (axis: Axis) => (axis === 'x' ? 'y' : 'x');
export function centre(i: Item, axis: Axis) {
  return i[axis] + (axis === 'x' ? i.width : i.height) / 2;
}
const rank = (s: string) => Number(s) || s.charCodeAt(0) - 64;
function aligned(ordered: Mark[]) {
  if (ordered.length < 2) return false;
  const sign = Math.sign(ordered[1].pagePosition - ordered[0].pagePosition);
  if (!sign) return false;
  return ordered.every(
    (m, i) =>
      !i ||
      (Number.isNaN(Number(m.label)) === Number.isNaN(Number(ordered[0].label)) &&
        rank(m.label) === rank(ordered[i - 1].label) + 1 &&
        (m.pagePosition - ordered[i - 1].pagePosition) * sign > 0),
  );
}

function bands(items: Item[], axis: Axis) {
  const groups = new Map<string, Mark[]>();
  for (const item of items) {
    const label = item.text.trim().toUpperCase();
    if (!/^(?:[A-Z]|[1-9]\d?)$/.test(label) || !item.width || !item.height) continue;
    const key = typeofLabel(label) + Math.round(centre(item, across(axis)) * 120);
    const band = groups.get(key) ?? [];
    band.push({ axis, label, pagePosition: centre(item, axis) });
    groups.set(key, band);
  }
  return [...groups.values()]
    .filter((row) => row.length <= 99)
    .map((row) => row.sort((a, b) => rank(a.label) - rank(b.label)))
    .filter(aligned);
}
const typeofLabel = (s: string) => (Number(s) ? 'number' : 'letter');

function best(rows: Mark[][]) {
  const sorted = rows.sort((a, b) => b.length - a.length);
  const row = sorted[0] ?? [];
  const competing = sorted
    .slice(1)
    .some(
      (other) =>
        other.length === row.length &&
        other.some(
          (m, i) =>
            m.label !== row[i].label || Math.abs(m.pagePosition - row[i].pagePosition) > 0.003,
        ),
    );
  return competing ? [] : row;
}
export function readLines(input: GridInput, axis: Axis) {
  const found = best(bands(input.items, axis));
  const manual = input.corrections?.lines?.filter((m) => m.axis === axis) ?? [];
  const byName = new Map(found.map((m) => [m.label, m]));
  if (new Set(manual.map((m) => m.label)).size !== manual.length) return [];
  for (const m of manual) byName.set(m.label, m);
  const lines = [...byName.values()].sort((a, b) => rank(a.label) - rank(b.label));
  return aligned(lines) ? lines : [];
}

// Schedule cells can sit exactly at the midpoint of an overall dimension.
// Exclude the row from its mark to the right, keeping plan text to its left.
export function planText(items: Item[]) {
  const marks = new Set(items.filter((i) => /^[A-Z]{1,2}[- ]?\d+[A-Z]?$/i.test(i.text.trim())));
  const starts = new Map<number, number>();
  for (const mark of scheduleRows(items, marks)) {
    const row = Math.round(centre(mark, 'y') * 250);
    for (const key of [row - 1, row, row + 1])
      starts.set(key, Math.min(mark.x, starts.get(key) ?? 1));
  }
  return items.filter((i) => i.x < (starts.get(Math.round(centre(i, 'y') * 250)) ?? 2));
}
