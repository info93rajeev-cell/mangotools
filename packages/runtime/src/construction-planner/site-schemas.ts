import { cementAge } from './cement-age.ts';
import { MAX_STAGE_PHOTOS } from './site-types.ts';
import { isWorkPhoto } from './work-photo.ts';
/** Validation for site-management records in saved projects and imported backups. */

import { z } from 'zod';

function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export const calendarDateSchema = z.string().refine(isCalendarDate);
const date = calendarDateSchema;
const money = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/);
export const quantitySchema = z.string().regex(/^\d{1,12}(\.\d{1,4})?$/);
const quantity = quantitySchema;
const id = z.string().min(1).max(120);
const text = z.string().max(500);

const planSchema = z.strictObject({
  builtUpAreaSqFtPerFloor: quantity,
  storeys: z.number().int().min(1).max(60),
  startDate: date,
  totalBudget: money.optional(),
});

const stageSchema = z.strictObject({
  id,
  templateId: id,
  floor: z.number().int().min(0).max(59).optional(),
  customName: text.optional(),
  status: z.enum(['not-started', 'in-progress', 'blocked', 'done']),
  progressPercent: z.number().int().min(0).max(100),
  durationDays: z.number().int().min(0).max(3650).optional(),
  waitDays: z.number().int().min(0).max(3650).optional(),
  actualStart: date.optional(),
  actualFinish: date.optional(),
  checksDone: z.array(id),
  holdPointConfirmedBy: text.optional(),
  note: text.optional(),
  overrides: z
    .array(
      z.strictObject({
        date,
        by: text.trim().min(1),
        reason: text.trim().min(1),
        skipped: z.array(id).max(200),
        cubeStrength: quantity.optional(),
      }),
    )
    .optional(),
  cubeResults: z.strictObject({ day7: quantity.optional(), day28: quantity.optional() }).optional(),
  testRecord: z
    .strictObject({
      tester: text.optional(),
      licence: text.optional(),
      pressure: quantity.optional(),
      minutes: quantity.optional(),
      insulation: quantity.optional(),
      earthOhm: quantity.optional(),
      rccbMs: quantity.optional(),
    })
    .optional(),
  concreteGrade: z
    .string()
    .regex(/^M[1-9]\d{1,2}$/)
    .optional(),
  photos: z.array(z.string().refine(isWorkPhoto)).max(MAX_STAGE_PHOTOS).optional(),
});

const workerSchema = z.strictObject({
  id,
  name: text.min(1),
  trade: text,
  dailyWage: money,
  phone: z.string().max(30).optional(),
  active: z.boolean(),
});

const markSchema = z.strictObject({
  status: z.enum(['present', 'half', 'absent']),
  overtimeHours: quantity.optional(),
  dailyWage: money,
  overtimeRatePerHour: money.optional(),
});

const paidVia = z.enum(['cash', 'upi', 'bank', 'cheque']);
const proof = {
  paidVia: paidVia.optional(),
  receivedBy: text.optional(),
  reference: text.optional(),
};
const partPayments = z
  .array(z.strictObject({ id, date, amount: money, ...proof }))
  .min(1)
  .optional();

/** Money a shop took off a bill for returned goods. The id is that of the return entry. */
const billCuts = z
  .array(z.strictObject({ id, date, amount: money }))
  .min(1)
  .optional();

const paymentSchema = z.strictObject({
  id,
  workerId: id,
  date,
  amount: money,
  kind: z.enum(['wage', 'advance']),
  paidVia: paidVia.optional(),
  note: text.optional(),
});

const choice = z
  .strictObject({
    id,
    kind: z.enum(['tiles', 'taps', 'paint', 'doors', 'switches', 'fans', 'ac']),
    detail: text.optional(),
    chosen: z.boolean(),
    decideBy: date.optional(),
    stageId: id.optional(),
    daysBefore: z.int().min(0).max(9999).optional(),
  })
  .refine((c) =>
    c.decideBy
      ? !c.stageId && c.daysBefore === undefined
      : !!c.stageId && c.daysBefore !== undefined,
  );
const materialSchema = z
  .strictObject({
    brand: text.optional(),
    grade: text.optional(),
    photos: z.array(z.string().refine(isWorkPhoto)).max(3).optional(),
    manufactureYear: z.int().optional(),
    manufactureWeek: z.int().optional(),
    id,
    date,
    material: text.min(1),
    unit: z.string().min(1).max(30),
    kind: z.enum(['received', 'used', 'returned', 'wasted']),
    quantity,
    amount: money.optional(),
    paidAmount: money.optional(),
    payments: partPayments,
    cuts: billCuts,
    supplier: text.optional(),
    stageId: id.optional(),
    note: text.optional(),
  })
  .refine((m) => {
    const dated = m.manufactureWeek !== undefined || m.manufactureYear !== undefined;
    if (m.kind !== 'received')
      return !dated && !m.brand && !m.grade && !m.photos && !m.payments && !m.cuts;
    if (!dated) return true;
    return (
      /^(cement|सीमेंट)$/i.test(m.material) &&
      !!cementAge(m.manufactureWeek ?? 0, m.manufactureYear ?? 0, m.date)
    );
  });
const contractStage = z.strictObject({
  id,
  name: text.trim().min(1),
  amountPaise: z.string().regex(/^[1-9]\d{0,13}$/),
  stageIds: z.array(id).min(1),
  partIds: z.array(id).optional(),
});
const expenseSchema = z.strictObject({
  ...proof,
  extraWorkId: id.optional(),
  payments: partPayments,
  contractStageId: id.optional(),
  earlyReason: text.trim().min(1).optional(),
  contractorAdvance: z.literal(true).optional(),
  id,
  date,
  category: z.enum(['contractor', 'professional', 'approval', 'equipment', 'transport', 'other']),
  description: text,
  amount: money,
  paidAmount: money.optional(),
  stageId: id.optional(),
});

const extraSchema = z
  .strictObject({
    id,
    change: text.trim().min(1),
    why: text.trim().min(1),
    askedBy: text.trim().min(1),
    date,
    pricePaise: z.string().regex(/^(?:0|-?[1-9]\d{0,13})$/),
    extraDays: z.int().min(0).max(36500),
    status: z.enum(['proposed', 'approved', 'refused']),
    decidedBy: text.trim().min(1).optional(),
    decidedOn: date.optional(),
  })
  .refine((e) =>
    e.status === 'proposed'
      ? !e.decidedBy && !e.decidedOn
      : !!e.decidedBy && !!e.decidedOn && e.decidedOn >= e.date,
  );
const issueSchema = z
  .strictObject({
    id,
    date,
    description: text.trim().min(1),
    stageId: id.optional(),
    photos: z.array(z.string().refine(isWorkPhoto)).max(3).optional(),
    trade: z.string().trim().min(1).max(60).optional(),
    closedOn: date.optional(),
    closedBy: text.trim().min(1).optional(),
  })
  .refine((issue) => Boolean(issue.closedOn) === Boolean(issue.closedBy));
export const siteManagementSchema = z.strictObject({
  extraWork: z.array(extraSchema).optional(),
  role: z.enum(['owner', 'engineer']),
  plan: planSchema.optional(),
  stages: z.array(stageSchema),
  workers: z.array(workerSchema),
  attendance: z.record(date, z.record(id, markSchema)),
  workerPayments: z.array(paymentSchema),
  choices: z.array(choice).optional(),
  materials: z.array(materialSchema),
  expenses: z.array(expenseSchema),
  contractStages: z.array(contractStage).optional(),
  issues: z.array(issueSchema).max(500).optional(),
  noWorkDays: z.array(date).max(5000).optional(),
});
