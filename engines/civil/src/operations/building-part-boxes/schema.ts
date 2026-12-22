import { z } from 'zod';
import { lineSchema } from '../drawing-grid-layout/schema.ts';
import { tagOutput } from '../drawing-part-tags/schema.ts';

const size = z.string().regex(/^(?:[1-9]\d{0,5}|1000000)$/);
const position = z.string().regex(/^-?(?:0|[1-9]\d{0,5}|1000000)$/);
const coord = z.int().min(-1000000).max(1000000);
const extent = z.int().min(1).max(1000000);
const level = z.int().min(-1).max(60);
export const boxSchema = z.strictObject({
  x: coord,
  y: coord,
  z: coord,
  dx: extent,
  dy: extent,
  dz: extent,
});
export type Box = z.infer<typeof boxSchema>;
const mark = z.string().trim().min(1).max(60);
const id = z.string().min(1).max(120);
const kind = z.enum(['footing', 'column', 'beam', 'slab']);
const unit = z.number().min(0).max(1);
const pageBox = z.strictObject({ x: unit, y: unit, width: unit, height: unit });
const part = z.strictObject({
  id,
  mark,
  kind: z.string().min(1).max(60),
  level,
  box: pageBox.optional(),
  confirmed: z.boolean(),
});
const member = z.strictObject({
  mark,
  kind,
  widthMm: size.optional(),
  lengthMm: size.optional(),
  depthMm: size.optional(),
  heightMm: size.optional(),
  thicknessMm: size.optional(),
});
const storey = z.strictObject({
  level,
  floorTopMm: position,
  storeyHeightMm: size,
  beamTopMm: position,
});
export const input = z.strictObject({
  grid: z.strictObject({ confirmed: z.boolean(), lines: z.array(lineSchema).max(200) }),
  parts: z
    .array(part)
    .max(5000)
    .refine((p) => new Set(p.map((x) => x.id)).size === p.length),
  members: z.array(member).max(5000),
  levels: z
    .array(storey)
    .max(62)
    .refine((p) => new Set(p.map((x) => x.level)).size === p.length),
  foundationDepthMm: size.optional(),
  supports: z
    .array(z.strictObject({ level, box: boxSchema }))
    .max(5000)
    .optional(),
});
export type Input = z.infer<typeof input>;
export type Member = z.infer<typeof member>;
export type Part = z.infer<typeof part>;
export type Storey = z.infer<typeof storey>;
const reason = z.enum([
  'not-confirmed',
  'unsupported',
  'grid',
  'page-box',
  'member',
  'duplicate-mark',
  'level',
  'depth',
  'sizes',
  'crossing',
  'beam-line',
  'bay',
  'columns',
  'outside-range',
]);
export type Reason = z.infer<typeof reason>;
export const output = z.strictObject({
  placed: z.array(z.strictObject({ id, box: boxSchema })),
  unplaced: z.array(z.strictObject({ id, reason })),
  clashes: z.array(z.strictObject({ id, writtenMm: z.string(), clearMm: z.string() })),
  working: tagOutput.shape.working,
});
export type Output = z.infer<typeof output>;
