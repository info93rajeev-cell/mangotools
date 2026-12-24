import { z } from 'zod';
import { calendarDateSchema } from './site-schemas.ts';

const id = z.string().min(1).max(120);
const fraction = z.number().min(0).max(1);

export const drawingMarkSchema = z
  .strictObject({
    drawingId: id,
    page: z.number().int().min(1).max(10_000),
    x: fraction,
    y: fraction,
    width: fraction.gt(0),
    height: fraction.gt(0),
  })
  .refine((mark) => mark.x + mark.width <= 1.000001 && mark.y + mark.height <= 1.000001);

const linkSchema = z.strictObject({
  memberId: id,
  marks: z.array(drawingMarkSchema).max(50),
  stageId: id.optional(),
  done: z.array(
    z.strictObject({ id, date: calendarDateSchema, count: z.number().int().min(1).max(100_000) }),
  ),
});

function hasUniqueIds(links: { memberId: string; done: { id: string }[] }[]): boolean {
  const entries = links.flatMap((link) => link.done.map((entry) => entry.id));
  const members = links.map((link) => link.memberId);
  return new Set(members).size === members.length && new Set(entries).size === entries.length;
}

export const memberLinksSchema = z.array(linkSchema).refine(hasUniqueIds);
