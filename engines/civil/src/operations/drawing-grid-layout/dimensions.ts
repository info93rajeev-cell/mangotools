import { add, compare, div, mul, sub } from '@mangotools/engine-numeric';
import type { Item } from '../drawing-part-tags/schema.ts';
import { across, centre } from './lines.ts';
import type { Axis, Grid, GridInput, Interval, Mark } from './schema.ts';

type Dimension = { position: number; offset: number; value: string };
function dimensions(items: Item[], axis: Axis, cross: Mark[]) {
  const span = cross.map((m) => m.pagePosition);
  const low = Math.min(...span),
    high = Math.max(...span);
  const result: Dimension[] = [];
  for (const i of items) {
    const raw = /^([1-9]\d{2,7})(?:\.0+)?\s*(?:mm)?$/i.exec(i.text.trim());
    if (!raw || !i.width || !i.height) continue;
    const offset = centre(i, across(axis));
    if (offset > low && offset < high) continue;
    result.push({ position: centre(i, axis), offset, value: raw[1] });
  }
  return result;
}
const mid = (a: Mark, b: Mark) => (a.pagePosition + b.pagePosition) / 2;
function interval(input: GridInput, dims: Dimension[], a: Mark, b: Mark): Interval {
  const key = { axis: a.axis, from: a.label, to: b.label };
  const edits =
    input.corrections?.spacing?.filter(
      (c) => c.axis === key.axis && c.from === key.from && c.to === key.to,
    ) ?? [];
  if (edits.length === 1) return { ...key, distanceMm: edits[0].distanceMm, source: 'entered' };
  const tolerance = Math.abs(a.pagePosition - b.pagePosition) * 0.1;
  const matches = dims.filter((d) => Math.abs(d.position - mid(a, b)) <= tolerance);
  const sizes = new Set(matches.map((m) => m.value));
  if (edits.length || sizes.size > 1) return { ...key, distanceMm: null, source: 'ambiguous' };
  const distanceMm = matches[0]?.value ?? null;
  return { ...key, distanceMm, source: distanceMm ? 'printed' : 'missing' };
}

export type Scale = { axis: Axis; label: string; ratio: string };
function checkTotal(lines: Mark[], dims: Dimension[], grid: Grid, total: string | null) {
  if (lines.length < 3 || total === null) return;
  const first = lines[0],
    last = lines[lines.length - 1];
  const centre = mid(first, last);
  const tolerance = Math.abs(first.pagePosition - last.pagePosition) * 0.025;
  const totals = dims.filter((d) => Math.abs(centre - d.position) <= tolerance);
  const conflict = totals.some(
    (d) =>
      d.value !== total &&
      !lines.some(
        (m, i) =>
          i &&
          Math.abs(d.position - mid(lines[i - 1], m)) < tolerance &&
          dims.some((other) => other !== d && Math.abs(other.offset - d.offset) < 0.006),
      ),
  );
  if (conflict)
    grid.issues.push({
      axis: first.axis,
      label: first.label + '–' + last.label,
      reason: 'overall',
    });
}

export function measure(
  input: GridInput,
  grid: Grid,
  lines: Mark[],
  cross: Mark[],
  scales: Scale[],
) {
  if (!lines.length) return;
  const axis = lines[0].axis;
  const dims = dimensions(input.items, axis, cross);
  const page = axis === 'x' ? input.pageWidth : input.pageHeight;
  let positionMm: string | null = '0';
  grid.lines.push({ ...lines[0], positionMm });
  for (const [i, m] of lines.entries()) {
    if (!i) continue;
    const gap = interval(input, dims, lines[i - 1], m);
    grid.spacing.push(gap);
    const delta = Math.abs(m.pagePosition - lines[i - 1].pagePosition) * page;
    if (!gap.distanceMm) {
      grid.issues.push({
        axis,
        label: m.label,
        reason: gap.source === 'ambiguous' ? 'ambiguous' : 'spacing',
      });
      positionMm = null;
    } else {
      if (positionMm !== null) positionMm = add(positionMm, gap.distanceMm);
      scales.push({ axis, label: m.label, ratio: div(delta.toFixed(10), gap.distanceMm) });
    }
    grid.lines.push({ ...m, positionMm });
  }
  checkTotal(lines, dims, grid, positionMm);
}

// Text centres vary slightly with font metrics. Compare page units per written mm.
// A 1% discrepancy blocks confirmation. Never move a line or infer missing mm.
export function checkScale(grid: Grid, scales: Scale[]) {
  if (!scales.length) return;
  const order = [...scales].sort((a, b) => compare(a.ratio, b.ratio));
  const median = order[Math.floor(order.length / 2)].ratio;
  for (const { axis, label, ratio } of scales) {
    const [a, b] = compare(ratio, median) > 0 ? [ratio, median] : [median, ratio];
    if (compare(sub(a, b), mul(b, '0.01')) > 0 || compare(ratio, '0') === 0)
      grid.issues.push({ axis, label, reason: 'scale' });
  }
}
