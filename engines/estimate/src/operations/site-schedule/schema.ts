import { z } from 'zod';

const day = z.int().nonnegative();
const actual = z.strictObject({ startDay: day.optional(), finishDay: day.optional() });
export const scheduleInput = z.strictObject({
  storeys: z.int().min(1).max(60),
  overrides: z.record(z.string(), day).optional(),
  waitOverrides: z.record(z.string(), day).optional(),
  actuals: z.record(z.string(), actual).optional(),
  // Keeps a floor's props standing until the slab cast above them can carry itself.
  propsStayForSlabAbove: z.boolean().optional(),
  // A plan with the wiring stage and the electrical and plumbing order that comes with it.
  tradePlan: z.boolean().optional(),
  today: day.optional(),
});
const item = z.strictObject({
  id: z.string(),
  templateId: z.string(),
  floor: day.optional(),
  phase: z.string(),
  hold: z.boolean(),
  baselineStart: day,
  baselineFinish: day,
  forecastStart: day,
  forecastFinish: day,
  waitingFor: z.array(z.string()),
  critical: z.boolean(),
});
export const scheduleOutput = z.strictObject({
  items: z.array(item),
  baselineTotalDays: day,
  forecastTotalDays: day,
  delayDays: day,
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});
export type ScheduleInput = z.infer<typeof scheduleInput>;
export type Item = z.infer<typeof item>;
