import { z } from 'zod';

// Mirror the CP-1 wire fields without coupling a pure engine to runtime storage.
const date = z.iso.date();
const money = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/);
const quantity = z.string().regex(/^\d{1,12}(\.\d{1,4})?$/);
const id = z.string().min(1).max(120);
const text = z.string().max(500);

const workerSchema = z.strictObject({
  id,
  name: text.min(1),
  trade: text,
  dailyWage: money,
  phone: z.string().max(30).optional(),
  active: z.boolean(),
});

const markSchema = z.strictObject({
  date,
  workerId: id,
  status: z.enum(['present', 'half', 'absent']),
  overtimeHours: quantity.optional(),
  dailyWage: money,
  overtimeRatePerHour: money.optional(),
});

const paymentSchema = z.strictObject({
  id,
  workerId: id,
  date,
  amount: money,
  kind: z.enum(['wage', 'advance']),
  note: text.optional(),
});

/** Money paid after the bill date, each on its own day. */
const laterPayments = z.array(z.strictObject({ date, amount: money })).optional();

const materialSchema = z.strictObject({
  id,
  date,
  material: text.min(1),
  unit: z.string().min(1).max(30),
  kind: z.enum(['received', 'used', 'returned', 'wasted']),
  quantity,
  amount: money.optional(),
  paidAmount: money.optional(),
  laterPayments,
  /** Money the shop took off this bill later, for goods sent back. */
  laterCredits: laterPayments,
  supplier: text.optional(),
  stageId: id.optional(),
  note: text.optional(),
});

const expenseSchema = z.strictObject({
  id,
  date,
  category: z.enum(['contractor', 'professional', 'approval', 'equipment', 'transport', 'other']),
  description: text,
  amount: money,
  paidAmount: money.optional(),
  laterPayments,
  stageId: id.optional(),
});

export const ledgerInput = z.strictObject({
  workers: z.array(workerSchema),
  attendance: z.array(markSchema),
  workerPayments: z.array(paymentSchema),
  materials: z.array(materialSchema),
  expenses: z.array(expenseSchema),
  totalBudget: money.optional(),
  from: date.optional(),
  to: date.optional(),
  /** New callers set it, so that an absent day pays no overtime. Old inputs are unchanged. */
  ignoreAbsentOvertime: z.boolean().optional(),
});
export type LedgerInput = z.infer<typeof ledgerInput>;

const amount = z.string().regex(/^-?\d+\.\d{2}$/);
const counts = z.int().nonnegative();
export const ledgerOutput = z.strictObject({
  workers: z.array(
    z.strictObject({
      workerId: id,
      present: counts,
      half: counts,
      absent: counts,
      overtimeHours: z.string(),
      earned: amount,
      paid: amount,
      balance: amount,
      balanceToDate: amount,
    }),
  ),
  stock: z.array(
    z.strictObject({
      material: text,
      unit: text,
      received: z.string(),
      used: z.string(),
      returned: z.string(),
      wasted: z.string(),
      inHand: z.string(),
    }),
  ),
  unpricedOvertime: z.array(z.strictObject({ workerId: id, name: text, date, path: z.string() })),
  labour: amount,
  material: amount,
  expense: amount,
  totalCost: amount,
  cashPaid: amount,
  payable: amount,
  dueToPay: amount,
  workerAdvance: amount,
  budgetRemaining: amount.nullable(),
  budgetUsedPercent: amount.nullable(),
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});
export type LedgerOutput = z.infer<typeof ledgerOutput>;
