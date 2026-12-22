import { z } from 'zod';
import { BUILD_PART_STEPS, type BuildModel, type BuildPartKind } from './build-part-types.ts';
import { drawingMarkSchema } from './member-link-schemas.ts';
import { calendarDateSchema } from './site-schemas.ts';

const id = z.string().min(1).max(120);
const text = z.string().trim().min(1).max(500);
const position = z.int().min(-1_000_000).max(1_000_000);
const size = z.int().min(1).max(1_000_000);
const level = z.int().min(-1).max(60);
const kinds = Object.keys(BUILD_PART_STEPS) as [BuildPartKind, ...BuildPartKind[]];

const boxSchema = z.strictObject({
  x: position,
  y: position,
  z: position,
  dx: size,
  dy: size,
  dz: size,
});

const roomSchema = z.strictObject({
  id,
  name: text,
  nameHi: text.optional(),
  level,
  box: boxSchema.optional(),
});

import { isWorkPhoto } from './work-photo.ts';

const logSchema = z.strictObject({
  photos: z.array(z.string().refine(isWorkPhoto)).max(3).optional(),
  id,
  step: z.int().min(0).max(10),
  date: calendarDateSchema,
  by: text.optional(),
  note: text.optional(),
  allowedBy: z.strictObject({ name: text, reason: text }).optional(),
});

const partSchema = z.strictObject({
  id,
  mark: z.string().trim().min(1).max(60),
  kind: z.enum(kinds),
  level,
  roomIds: z.array(id).max(50),
  memberId: id.optional(),
  dxfDrawingId: id.optional(),
  source: drawingMarkSchema.optional(),
  schematic: z.literal(true).optional(),
  boxes: z.array(boxSchema).max(50),
  confirmed: z.boolean(),
  facts: z.record(z.string().min(1).max(60), text).optional(),
  plannedFor: calendarDateSchema.optional(),
  log: z.array(logSchema).max(10),
});

const unique = (ids: string[]) => new Set(ids).size === ids.length;

/** Steps run 0, 1, 2 with no gaps, and work is recorded only on parts a person has accepted. */
function isConsistent(model: BuildModel): boolean {
  const rooms = new Set(model.rooms.map((room) => room.id));
  return (
    unique(model.rooms.map((room) => room.id)) &&
    unique(model.parts.map((part) => part.id)) &&
    unique(model.parts.flatMap((part) => part.log.map((entry) => entry.id))) &&
    model.parts.every(
      (part) =>
        part.roomIds.every((roomId) => rooms.has(roomId)) &&
        part.log.length <= BUILD_PART_STEPS[part.kind].length &&
        part.log.every((entry, index) => entry.step === index) &&
        (part.confirmed || part.log.length === 0),
    )
  );
}

export const buildModelSchema = z
  .strictObject({ rooms: z.array(roomSchema).max(500), parts: z.array(partSchema).max(5000) })
  .refine(isConsistent);
