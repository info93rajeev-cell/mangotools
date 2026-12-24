import { z } from 'zod';
import { BUILD_PART_STEPS, type BuildModel, type BuildPartKind } from './build-part-types.ts';
import { drawingMarkSchema } from './member-link-schemas.ts';
import { calendarDateSchema, quantitySchema } from './site-schemas.ts';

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

const testSchema = z.strictObject({
  pressure: quantitySchema.optional(),
  minutes: quantitySchema.optional(),
  insulation: quantitySchema.optional(),
  earthOhm: quantitySchema.optional(),
  earthJoined: z.literal(true).optional(),
  rccbTripped: z.literal(true).optional(),
});

const logSchema = z.strictObject({
  test: testSchema.optional(),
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

const faultEventSchema = z.strictObject({
  id,
  action: z.enum(['opened', 'fixed', 'closed', 'reopened']),
  date: calendarDateSchema,
  by: text.optional(),
  note: text.optional(),
});

const faultSchema = z.strictObject({
  id,
  partId: id,
  roomId: id.optional(),
  description: text,
  assignee: text.optional(),
  dueDate: calendarDateSchema.optional(),
  photos: z.array(z.string().refine(isWorkPhoto)).max(3).optional(),
  status: z.enum(['open', 'fixed', 'closed']),
  history: z.array(faultEventSchema).min(1).max(100),
});

const unique = (ids: string[]) => new Set(ids).size === ids.length;

/** Steps run 0, 1, 2 with no gaps, and work is recorded only on parts a person has accepted. */
function isConsistent(model: BuildModel): boolean {
  const rooms = new Set(model.rooms.map((room) => room.id));
  const partIds = new Set(model.parts.map((part) => part.id));
  const faults = model.faults ?? [];
  return (
    unique(model.rooms.map((room) => room.id)) &&
    unique(model.parts.map((part) => part.id)) &&
    unique(model.parts.flatMap((part) => part.log.map((entry) => entry.id))) &&
    unique(faults.map((fault) => fault.id)) &&
    unique(faults.flatMap((fault) => fault.history.map((event) => event.id))) &&
    model.parts.every(
      (part) =>
        part.roomIds.every((roomId) => rooms.has(roomId)) &&
        part.log.length <= BUILD_PART_STEPS[part.kind].length &&
        part.log.every((entry, index) => entry.step === index) &&
        (part.confirmed || part.log.length === 0),
    ) &&
    faults.every((fault) => partIds.has(fault.partId) && (!fault.roomId || rooms.has(fault.roomId)))
  );
}

export const buildModelSchema = z
  .strictObject({
    rooms: z.array(roomSchema).max(500),
    parts: z.array(partSchema).max(5000),
    wallsCarrySlab: z.boolean().optional(),
    pipeCorner: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).optional(),
    faults: z.array(faultSchema).max(500).optional(),
  })
  .refine(isConsistent);
