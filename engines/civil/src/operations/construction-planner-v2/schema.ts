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

const axis = z.enum(['length', 'width']);
const slab = slabZoneMemberSchema.extend({
  mainBarsRunAlong: z.union([axis, trackedValueSchema(axis).transform((field) => field.value)]),
});
export const plannerInput = constructionPlannerInput.extend({
  members: z.array(
    z.discriminatedUnion('memberType', [
      footingMemberSchema,
      columnMemberSchema,
      beamMemberSchema,
      slab,
    ]),
  ),
});
export type Member = z.infer<typeof plannerInput>['members'][number];
export type Input = z.infer<typeof plannerInput>;

const bar = barScheduleItemSchema.extend({ group: z.string() });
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
