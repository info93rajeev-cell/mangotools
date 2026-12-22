import { z } from 'zod';
import { pageInput, tagOutput } from '../drawing-part-tags/schema.ts';

const axis = z.enum(['x', 'y']);
export type Axis = z.infer<typeof axis>;
const label = z
  .string()
  .trim()
  .regex(/^(?:[A-Z]|[1-9]\d?)$/);
const mark = z.strictObject({ axis, label, pagePosition: z.number().min(0).max(1) });
const gap = z.strictObject({ axis, from: label, to: label });
export const mm = z.string().regex(/^[1-9]\d{0,7}$/);
export const gridInput = pageInput.extend({
  corrections: z
    .strictObject({
      lines: z.array(mark).max(200).optional(),
      spacing: z
        .array(gap.extend({ distanceMm: mm }))
        .max(200)
        .optional(),
    })
    .optional(),
});
export type GridInput = z.infer<typeof gridInput>;
export type Mark = z.infer<typeof mark>;
export const lineSchema = mark.extend({
  positionMm: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,9})$/)
    .nullable(),
});
const interval = gap.extend({
  distanceMm: mm.nullable(),
  source: z.enum(['printed', 'entered', 'missing', 'ambiguous']),
});
export type Interval = z.infer<typeof interval>;
const issue = z.strictObject({
  axis,
  label: z.string(),
  reason: z.enum(['labels', 'spacing', 'ambiguous', 'scale', 'overall', 'correction']),
});
export type Issue = z.infer<typeof issue>;
export const gridOutput = z.strictObject({
  lines: z.array(lineSchema),
  spacing: z.array(interval),
  issues: z.array(issue),
  confidence: z.enum(['high', 'low']),
  ready: z.boolean(),
  working: tagOutput.shape.working,
});
export type Grid = z.infer<typeof gridOutput>;
