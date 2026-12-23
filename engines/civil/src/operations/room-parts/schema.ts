import { z } from 'zod';
import { boxSchema } from '../building-part-boxes/schema.ts';
import { tagOutput } from '../drawing-part-tags/schema.ts';

export const kinds = [
  'floor',
  'light-circuit',
  'power-circuit',
  'ac-circuit',
  'distribution-board',
  'earthing',
  'cold-water',
  'hot-water',
  'waste',
  'soil',
  'vent',
  'rainwater',
  'tank',
  'sump',
  'pump',
  'chamber',
  'sewer-line',
  'septic-tank',
] as const;
const kind = z.enum(kinds);
const field = z.string().trim().min(1).max(100).optional();
const ELECTRIC = ['circuit', 'breaker', 'wire', 'name', 'ways', 'main', 'rccb', 'type'];
const WATER = ['pipe', 'slope', 'material', 'litres', 'name'];
const facts = z.strictObject({
  circuit: field,
  breaker: field,
  wire: field,
  /** What a circuit feeds, for example a geyser. */
  name: field,
  ways: field,
  main: field,
  rccb: field,
  /** Kind of earth electrode. */
  type: field,
  pipe: field,
  slope: field,
  material: field,
  litres: field,
});
const choice = z
  .strictObject({
    kind,
    /** 2 and up for a second circuit of the same kind in one room. */
    n: z.int().min(2).max(20).optional(),
    facts: facts.optional(),
  })
  .refine((c) => {
    const i = kinds.indexOf(c.kind);
    return Object.keys(c.facts ?? {}).every(
      (key) => i > 0 && (i <= 5 ? ELECTRIC : WATER).includes(key),
    );
  });
const level = z.int().min(0).max(60);
const id = z.string().min(1).max(120);
const room = z
  .strictObject({
    id: id.max(77),
    name: z.string().trim().min(1).max(500),
    level,
    confirmed: z.literal(true),
    /** Left out for a room typed in by hand. Its work is then listed without a picture. */
    box: boxSchema.optional(),
    storeyHeightMm: z
      .string()
      .regex(/^(?:[1-9]\d{0,5}|1000000)$/)
      .optional(),
    walls: z.array(z.strictObject({ id, boxes: z.array(boxSchema).max(50) })).max(100),
    choices: z.array(choice).max(60),
  })
  .refine((r) => !r.box === !r.storeyHeightMm)
  .refine((r) => new Set(r.choices.map((c) => `${c.kind}:${c.n ?? 1}`)).size === r.choices.length);
export type Room = z.infer<typeof room>;
export const input = z
  .strictObject({ rooms: z.array(room).max(500) })
  .refine(
    ({ rooms }) =>
      new Set(rooms.map((r) => r.id)).size === rooms.length &&
      rooms.reduce((n, r) => n + r.choices.length, 0) <= 5000,
  );
const part = z.strictObject({
  id,
  kind,
  mark: z.string().min(1).max(60),
  roomIds: z.array(id).length(1),
  level,
  confirmed: z.literal(true),
  schematic: z.literal(true),
  boxes: z.array(boxSchema),
  facts: facts.optional(),
  log: z.array(z.never()).max(0),
});
export type Part = z.infer<typeof part>;
export const output = z.strictObject({ parts: z.array(part), working: tagOutput.shape.working });
