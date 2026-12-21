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

export type SiteScheduleItem = z.infer<typeof siteScheduleItemSchema>;
export type SiteScheduleOutput = z.infer<typeof siteScheduleOutputSchema>;
export type SiteLedgerOutput = z.infer<typeof siteLedgerOutputSchema> & { warnings: string[] };
export type SiteLedgerWorkerSummary = SiteLedgerOutput['workers'][number];
export type SiteLedgerStockItem = SiteLedgerOutput['stock'][number];
export type SiteLedgerUnpricedOvertime = SiteLedgerOutput['unpricedOvertime'][number];
