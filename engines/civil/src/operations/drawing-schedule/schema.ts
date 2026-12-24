import { z } from 'zod';
import { pageInput, tagOutput } from '../drawing-part-tags/schema.ts';
export const scheduleInput = pageInput.omit({ gridLabels: true });
const kind = z.enum(['footing', 'column', 'beam', 'slab']);
export type Kind = z.infer<typeof kind>;
const column = z.enum([
  'mark',
  'count',
  'length',
  'width',
  'depth',
  'mesh',
  'section',
  'height',
  'mainBars',
  'ties',
  'top',
  'bottom',
  'stirrups',
  'plan',
  'thickness',
  'main',
  'distribution',
]);
export type Column = z.infer<typeof column>;
const cell = z.strictObject({
  column,
  text: z.string().nullable(),
  box: tagOutput.shape.proposals.element.shape.box.nullable(),
  missing: z.enum(['heading', 'blank', 'ambiguous', 'unreadable']).nullable(),
});
export type Cell = z.infer<typeof cell>;
const row = z.strictObject({
  kind,
  mark: z.string().nullable(),
  scope: z.enum(['printed', 'per-floor', 'this-floor']),
  cells: z.array(cell),
  values: z.record(z.string(), z.string().regex(/^[1-9]\d{0,6}$/)),
  conflict: z.boolean(),
});
export type Row = z.infer<typeof row>;
export const scheduleOutput = z.strictObject({
  rows: z.array(row),
  working: tagOutput.shape.working,
});
