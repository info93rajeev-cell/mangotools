import { z } from 'zod';

const id = z
  .string()
  .min(1)
  .max(120)
  .refine((value) => value.trim().length > 0);
// Civil memberCount is a digit string, while site progress entries store whole numbers.
const count = z
  .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
  .pipe(z.int().positive());
const quantity = z.string().regex(/^\d+(?:\.\d+)?$/);

export const memberProgressInput = z.strictObject({
  members: z.array(
    z.strictObject({
      memberId: id,
      stageId: id.optional(),
      count,
      concreteM3: quantity,
      steelKg: quantity,
    }),
  ),
  done: z.array(z.strictObject({ memberId: id, count })),
});
export type ProgressInput = z.infer<typeof memberProgressInput>;

const pieces = z.int().nonnegative();
const measured = z.string().regex(/^\d+\.\d{3}$/);
const totals = z.strictObject({
  count: pieces,
  done: pieces,
  remaining: pieces,
  percent: z.string().regex(/^\d+\.\d{2}$/),
  concreteDoneM3: measured,
  concreteRemainingM3: measured,
  steelDoneKg: measured,
  steelRemainingKg: measured,
});
const stage = totals.extend({ stageId: id });
export const memberProgressOutput = z.strictObject({
  members: z.array(stage.extend({ memberId: id })),
  stages: z.array(stage),
  overall: totals,
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});
export type Totals = z.infer<typeof totals>;
export type ProgressOutput = z.infer<typeof memberProgressOutput>;
