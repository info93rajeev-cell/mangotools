import { z } from 'zod';
import { tagOutput } from '../drawing-part-tags/schema.ts';
export const decimal = z
  .string()
  .max(80)
  .regex(/^-?\d+(?:\.\d+)?$/);
export const point = z.strictObject({ x: decimal, y: decimal });
export const entity = z.strictObject({
  kind: z.enum([
    'LINE',
    'LWPOLYLINE',
    'POLYLINE',
    'ARC',
    'CIRCLE',
    'TEXT',
    'MTEXT',
    'DIMENSION',
    'INSERT',
  ]),
  layer: z.string().max(255),
  points: z.array(point).min(1).max(10000),
  closed: z.boolean().optional(),
  text: z.string().max(4096).optional(),
  radius: decimal.optional(),
  start: decimal.optional(),
  end: decimal.optional(),
  block: z.string().max(255).optional(),
  measurement: decimal.optional(),
});
export const skipped = z.strictObject({
  reason: z.string(),
  layer: z.string(),
  at: point.nullable(),
});
export const output = z.strictObject({
  entities: z.array(entity).max(20000),
  layers: z.array(z.string()),
  insUnits: z.number().int().nullable(),
  extents: z.strictObject({ min: point, max: point }).nullable(),
  unread: z.array(skipped),
  mmPerUnit: decimal.nullable(),
  requiresConfirmation: z.literal(true),
  dimension: z
    .strictObject({
      drawingLength: decimal,
      writtenMm: decimal,
      scaledMm: decimal.nullable(),
      agrees: z.boolean().nullable(),
      at: point,
    })
    .nullable(),
  working: tagOutput.shape.working,
});
export type Entity = z.infer<typeof entity>;
export type Point = z.infer<typeof point>;
export type Skipped = z.infer<typeof skipped>;
export type Drawing = z.infer<typeof output>;
