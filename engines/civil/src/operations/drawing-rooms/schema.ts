import { z } from 'zod';
import { boxSchema } from '../building-part-boxes/schema.ts';
import { lineSchema } from '../drawing-grid-layout/schema.ts';
import { pageInput, tagOutput } from '../drawing-part-tags/schema.ts';

const mm = z.string().regex(/^[1-9]\d{0,5}$/);
const offset = z.string().regex(/^(?:0|[1-9]\d{0,5})$/);
const selection = z.strictObject({
  id: z.string().max(60),
  wall: z.string().max(60),
  offset,
  sill: offset,
});
export const input = pageInput.omit({ gridLabels: true }).extend({
  grid: z.strictObject({ confirmed: z.boolean(), lines: z.array(lineSchema).max(200) }),
  thickness: mm.optional(),
  base: offset.optional(),
  height: mm.optional(),
  locations: z.array(selection).max(200).default([]),
});
const room = z.strictObject({
  id: z.string(),
  name: z.string(),
  size: z.string(),
  x: z.string(),
  y: z.string(),
  dx: z.string(),
  dy: z.string(),
  box: boxSchema.optional(),
  issue: z.enum(['size', 'ambiguous', 'details']).optional(),
});
const wall = z.strictObject({
  id: z.string(),
  axis: z.enum(['x', 'y']),
  rooms: z.array(z.string()),
  boxes: z.array(boxSchema),
});
const opening = z.strictObject({
  id: z.string(),
  mark: z.string(),
  size: z.string(),
  width: z.string(),
  height: z.string(),
  wall: z.string().optional(),
  box: boxSchema.optional(),
});
export const output = z.strictObject({
  rooms: z.array(room),
  walls: z.array(wall),
  openings: z.array(opening),
  issues: z.array(z.enum(['grid', 'schedule', 'position', 'thickness', 'range'])),
  writtenThickness: mm.optional(),
  working: tagOutput.shape.working,
});
export type Input = z.infer<typeof input>;
export type Plan = z.infer<typeof output>;
export type Room = z.infer<typeof room>;
export type Opening = z.infer<typeof opening>;
export type Wall = z.infer<typeof wall>;
