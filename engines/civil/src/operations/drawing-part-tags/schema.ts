import { z } from 'zod';

const fraction = z.number().min(0).max(1);
const box = z.strictObject({
  x: fraction,
  y: fraction,
  width: fraction,
  height: fraction,
});
const item = box
  .extend({ text: z.string().max(4096) })
  .refine((b) => b.x + b.width <= 1.000001 && b.y + b.height <= 1.000001);

export const pageInput = z.strictObject({
  pageWidth: z.number().positive(),
  pageHeight: z.number().positive(),
  items: z.array(item).max(50000),
  gridLabels: z.array(z.string().trim().min(1).max(60)).max(1000).optional(),
});
export type Page = z.infer<typeof pageInput>;
export type Item = Page['items'][number];

export const tagOutput = z.strictObject({
  proposals: z.array(
    z.strictObject({
      mark: z.string(),
      kind: z.enum(['footing', 'column', 'beam', 'slab', 'door', 'window', 'ventilator', 'stair']),
      box,
      confidence: z.enum(['high', 'low']),
      reason: z.enum(['plan mark', 'check kind']),
    }),
  ),
  ignored: z.array(
    z.strictObject({
      index: z.int().nonnegative(),
      reason: z.enum(['schedule row', 'sheet number', 'grid label', 'not a mark', 'empty box']),
    }),
  ),
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});
export type Tags = z.infer<typeof tagOutput>;
