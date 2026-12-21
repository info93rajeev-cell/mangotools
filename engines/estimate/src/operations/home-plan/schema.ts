import { z } from 'zod';

const money = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/);
const area = z.string().regex(/^\d{1,12}(\.\d{1,4})?$/);
export const homeInput = z.strictObject({
  builtUpAreaSqFtPerFloor: area,
  storeys: z.int().min(1).max(60),
  totalBudget: money.optional(),
  rates: z.record(z.string(), money).optional(),
});
const interval = z.strictObject({ low: z.string(), high: z.string() });
const range = interval.extend({ unit: z.string(), cost: interval.optional() });
const amounts = z.strictObject({
  prepare: z.string(),
  foundation: z.string(),
  structure: z.string(),
  walls: z.string(),
  finishing: z.string(),
  handover: z.string(),
});
export const homeOutput = z.strictObject({
  totalAreaSqFt: z.string(),
  ranges: z.strictObject({
    cement: range,
    steel: range,
    sand: range,
    aggregate: range,
    bricks: range,
  }),
  budgetByPhase: amounts.optional(),
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});
export type HomeInput = z.infer<typeof homeInput>;
export type HomeOutput = z.infer<typeof homeOutput>;
