import { z } from 'zod';

const stagePhaseSchema = z.enum([
  'prepare',
  'foundation',
  'structure',
  'walls',
  'finishing',
  'handover',
]);

const amountSchema = z.string().regex(/^-?\d+\.\d{2}$/);
const nonNegInt = z.number().int().nonnegative();

export const siteScheduleItemSchema = z.strictObject({
  id: z.string(),
  templateId: z.string(),
  floor: nonNegInt.optional(),
  phase: stagePhaseSchema,
  hold: z.boolean(),
  baselineStart: nonNegInt,
  baselineFinish: nonNegInt,
  forecastStart: nonNegInt,
  forecastFinish: nonNegInt,
  waitingFor: z.array(z.string()),
  critical: z.boolean(),
});

export const siteScheduleOutputSchema = z.strictObject({
  items: z.array(siteScheduleItemSchema),
  baselineTotalDays: nonNegInt,
  forecastTotalDays: nonNegInt,
  delayDays: nonNegInt,
  working: z
    .array(
      z.strictObject({
        ref: z.string(),
        formulaKey: z.string(),
        variables: z.record(z.string(), z.string()),
        result: z.string(),
      }),
    )
    .optional(),
});

export const siteLedgerOutputSchema = z.strictObject({
  workers: z.array(
    z.strictObject({
      workerId: z.string(),
      present: nonNegInt,
      half: nonNegInt,
      absent: nonNegInt,
      overtimeHours: z.string(),
      earned: amountSchema,
      paid: amountSchema,
      balance: amountSchema,
      balanceToDate: amountSchema,
    }),
  ),
  stock: z.array(
    z.strictObject({
      material: z.string(),
      unit: z.string(),
      received: z.string(),
      used: z.string(),
      returned: z.string(),
      wasted: z.string(),
      inHand: z.string(),
    }),
  ),
  unpricedOvertime: z.array(
    z.strictObject({
      workerId: z.string(),
      name: z.string(),
      date: z.string(),
      path: z.string(),
    }),
  ),
  labour: amountSchema,
  material: amountSchema,
  expense: amountSchema,
  totalCost: amountSchema,
  cashPaid: amountSchema,
  payable: amountSchema,
  dueToPay: amountSchema,
  workerAdvance: amountSchema,
  budgetRemaining: amountSchema.nullable(),
  budgetUsedPercent: amountSchema.nullable(),
  working: z
    .array(
      z.strictObject({
        ref: z.string(),
        formulaKey: z.string(),
        variables: z.record(z.string(), z.string()),
        result: z.string(),
      }),
    )
    .optional(),
});

const planInterval = z.strictObject({ low: z.string(), high: z.string() });
const planRange = planInterval.extend({ unit: z.string(), cost: planInterval.optional() });

export const homePlanOutputSchema = z.strictObject({
  totalAreaSqFt: z.string(),
  ranges: z.strictObject({
    cement: planRange,
    steel: planRange,
    sand: planRange,
    aggregate: planRange,
    bricks: planRange,
  }),
  budgetByPhase: z
    .strictObject({
      prepare: z.string(),
      foundation: z.string(),
      structure: z.string(),
      walls: z.string(),
      finishing: z.string(),
      handover: z.string(),
    })
    .optional(),
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});

export type SiteScheduleItem = z.infer<typeof siteScheduleItemSchema>;
export type SiteScheduleOutput = z.infer<typeof siteScheduleOutputSchema>;
export type SiteLedgerOutput = z.infer<typeof siteLedgerOutputSchema> & {
  warnings: string[];
  /** Part of dueToPay: finished and checked contractor stages not fully paid. */
  contractorDue: string;
  /** Agreed stages and approved extra work that are not due yet. Not in dueToPay. */
  contractorLater: string;
};
export type SiteLedgerWorkerSummary = SiteLedgerOutput['workers'][number];
export type SiteLedgerStockItem = SiteLedgerOutput['stock'][number];
export type SiteLedgerUnpricedOvertime = SiteLedgerOutput['unpricedOvertime'][number];
export type HomePlanOutput = z.infer<typeof homePlanOutputSchema> & { warnings: string[] };
