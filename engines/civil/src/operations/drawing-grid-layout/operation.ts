import { defineOperation, ok, warning } from '@mangotools/core';
import { z } from 'zod';
import { checkScale, measure, type Scale } from './dimensions.ts';
import { planText, readLines } from './lines.ts';
import { type Grid, type GridInput, gridInput, gridOutput } from './schema.ts';

function layout(page: GridInput) {
  const input = { ...page, items: planText(page.items) };
  const grid: Grid = {
    lines: [],
    spacing: [],
    issues: [],
    confidence: 'low',
    ready: false,
    working: [],
  };
  const x = readLines(input, 'x'),
    y = readLines(input, 'y');
  if (!x.length) grid.issues.push({ axis: 'x', label: '', reason: 'labels' });
  if (!y.length) grid.issues.push({ axis: 'y', label: '', reason: 'labels' });
  const scales: Scale[] = [];
  measure(input, grid, x, y, scales);
  measure(input, grid, y, x, scales);
  checkScale(grid, scales);
  for (const edit of input.corrections?.spacing ?? []) {
    if (!grid.spacing.some((g) => g.axis === edit.axis && g.from === edit.from && g.to === edit.to))
      grid.issues.push({ axis: edit.axis, label: edit.to, reason: 'correction' });
  }
  grid.ready = grid.issues.length === 0;
  grid.confidence = grid.ready ? 'high' : 'low';
  grid.working = grid.spacing.map((g, i) => ({
    ref: 'spacing.' + i + '.distanceMm',
    formulaKey: 'drawing.gridSpacing',
    variables: { axis: g.axis, from: g.from, to: g.to, source: g.source },
    result: g.distanceMm ?? 'unknown',
  }));
  const codes = [
    'CIVIL_ESTIMATION_AID_ONLY',
    'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
    'CIVIL_LOCAL_PRACTICE_VARIES',
    'CIVIL_NOT_PROFESSIONAL_REPLACEMENT',
  ];
  if (!page.items.some((i) => i.text.trim())) codes.unshift('CIVIL_NO_TEXT');
  return ok(
    grid,
    codes.map((code) => warning(code)),
  );
}
export const drawingGridLayout = defineOperation({
  id: 'civil.drawing.grid-layout',
  major: 1,
  title: 'Read a plan grid',
  summary: 'Check written grid distances and page alignment before placing parts.',
  input: gridInput,
  params: z.strictObject({}),
  output: gridOutput,
  errors: [],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: layout,
});
