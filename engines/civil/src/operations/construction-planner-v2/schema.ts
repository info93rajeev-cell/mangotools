import { z } from 'zod';
import {
  barScheduleItemSchema,
  beamMemberSchema,
  columnMemberSchema,
  constructionPlannerInput,
  constructionPlannerOutput,
  footingMemberSchema,
  memberCalculationResultSchema,
  slabZoneMemberSchema,
  trackedValueSchema,
} from '../construction-planner/schema.ts';

const lap = z.strictObject({
  count: trackedValueSchema(z.int().positive()),
  lengthMm: trackedValueSchema(z.number().positive()),
});
const laps = z.record(z.string(), lap).optional();
const footing = footingMemberSchema.extend({ laps });
const axis = z.enum(['length', 'width']);
const slab = slabZoneMemberSchema.extend({
  laps,
  mainBarsRunAlong: z.union([axis, trackedValueSchema(axis).transform((field) => field.value)]),
});
const hanger = z.enum(['straight', 'l-both', 'u-both']);
const beam = beamMemberSchema.extend({
  laps,
  hangerEnds: z.union([hanger, trackedValueSchema(hanger).transform((x) => x.value)]),
});
const bend = z.enum(['straight', 'l', 'u']);
const dowels = z.strictObject({
  count: trackedValueSchema(z.int().positive()),
  diameterMm: trackedValueSchema(z.number().positive()),
  lengthMm: trackedValueSchema(z.number().positive()),
  bend: z.union([bend, trackedValueSchema(bend).transform((x) => x.value)]),
  legMm: trackedValueSchema(z.number().nonnegative()),
});
const column = columnMemberSchema.extend({ laps, dowels: dowels.optional() });
export const plannerInput = constructionPlannerInput.extend({
  members: z.array(z.discriminatedUnion('memberType', [footing, column, beam, slab])),
});
export type Member = z.infer<typeof plannerInput>['members'][number];
export type Input = z.infer<typeof plannerInput>;

const lapResult = z.strictObject({
  count: z.string(),
  lengthMm: z.string(),
  addedLengthPerBarMm: z.string(),
  totalLengthM: z.string(),
  totalWeightKg: z.string(),
  baseCalculatedCutMm: z.string(),
  specifiedWeightChangeKg: z.string(),
});
const bar = barScheduleItemSchema.extend({
  lap: lapResult.optional(),
  group: z.string(),
  endCondition: z.enum(['straight', 'l', 'u', 'l-both', 'u-both']).optional(),
});
export type Bar = z.infer<typeof bar>;
const memberResult = memberCalculationResultSchema.extend({
  mainBarsRunAlong: axis.optional(),
  rebarItems: z.array(bar),
});
export const plannerOutput = constructionPlannerOutput.extend({
  bbsItems: z.array(bar),
  members: z.array(memberResult),
  notes: z.array(z.string()),
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});
export type Output = z.infer<typeof plannerOutput>;
