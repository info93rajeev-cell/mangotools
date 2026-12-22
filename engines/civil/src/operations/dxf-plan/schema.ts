import { z } from 'zod';
import { boxSchema } from '../building-part-boxes/schema.ts';
import { decimal, output as drawing, point, skipped } from '../dxf-entities/schema.ts';

const role = z.enum(['walls', 'doors', 'windows', 'dimensions', 'labels', 'section', 'ignore']);
export const mapping = z.strictObject({ layer: z.string().max(255), role });
const size = z.string().regex(/^[1-9]\d{0,5}$/);
const rect = z.strictObject({ min: point, max: point });
const windowSize = z.strictObject({ sillMm: size, headMm: size });
export const input = z.strictObject({
  text: z.string(),
  level: z.int().min(-1).max(60),
  layers: z.array(mapping).max(512).optional(),
  area: rect.optional(),
  known: z
    .strictObject({ drawingLength: decimal, actualMm: decimal, confirmed: z.literal(true) })
    .optional(),
  heights: z
    .strictObject({
      baseMm: z.string().regex(/^-?\d{1,6}$/),
      wallMm: size,
      doorMm: size,
      windowSize,
      overrides: z
        .array(windowSize.extend({ mark: z.string().max(40) }))
        .max(200)
        .optional(),
      slab: z
        .strictObject({ overhangMm: z.string().regex(/^\d{1,5}$/), thicknessMm: size })
        .optional(),
      confirmed: z.literal(true),
    })
    .optional(),
});
const room = z.strictObject({
  id: z.string(),
  name: z.string(),
  level: z.int(),
  box: boxSchema,
  shared: z.boolean(),
  outside: z.boolean(),
  door: z.boolean(),
  written: z.array(decimal).optional(),
  differs: z.boolean(),
});
const part = z.strictObject({
  id: z.string(),
  mark: z.string(),
  kind: z.enum(['wall', 'door', 'window', 'slab']),
  level: z.int(),
  roomIds: z.array(z.string()).max(50),
  confirmed: z.literal(false),
  boxes: z.array(boxSchema).min(1).max(50),
  log: z.array(z.never()),
  exterior: z.boolean(),
});
export const output = z.strictObject({
  suggested: z.array(mapping),
  unread: z.array(skipped),
  rooms: z.array(room),
  parts: z.array(part),
  stairs: z.array(z.strictObject({ at: point, treadMm: decimal, riserMm: decimal })),
  working: drawing.shape.working,
});
export type Input = z.infer<typeof input>;
export type Layer = z.infer<typeof mapping>;
export type Role = Layer['role'];
export type Room = z.infer<typeof room>;
export type Part = z.infer<typeof part>;
export type Heights = NonNullable<Input['heights']>;
