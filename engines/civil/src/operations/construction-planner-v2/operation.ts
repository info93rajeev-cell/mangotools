import { defineOperation, err, ok, type Result, type WorkingStep, warning } from '@mangotools/core';
import { add, compare } from '@mangotools/engine-numeric';
import civilPackage from '../../../package.json' with { type: 'json' };
import { messages } from '../../errors.ts';
import { rebarTotalTonnes } from '../../lib/rebar-weight.ts';
import {
  summarizeByConcreteGrade,
  summarizeByDiameter,
  summarizeByMemberType,
} from '../construction-planner/bbs-compute.ts';
import {
  computeSingleMemberConcreteVolumeM3,
  computeTotalMemberConcreteVolumeM3,
} from '../construction-planner/concrete-compute.ts';
import { constructionPlannerParams } from '../construction-planner/schema.ts';
import { schedule } from './schedule.ts';
import { type Input, type Member, type Output, plannerInput, plannerOutput } from './schema.ts';
import { validate } from './validation.ts';

function calculateMember(
  m: Member,
  working: WorkingStep[],
  index: number,
): Output['members'][number] {
  const rebarItems = schedule(m);
  const totalRebarWeightKg = rebarItems.reduce((sum, row) => add(sum, row.totalWeightKg), '0');
  const concreteVolumeM3PerMember = computeSingleMemberConcreteVolumeM3(m);
  const totalConcreteVolumeM3 = computeTotalMemberConcreteVolumeM3(m, concreteVolumeM3PerMember);
  for (const [j, row] of rebarItems.entries()) {
    if (row.lap)
      working.push({
        ref: `members.${index}.rebarItems.${j}.lap.addedLengthPerBarMm`,
        formulaKey: 'planner.laps',
        variables: { count: row.lap.count, lengthMm: row.lap.lengthMm },
        result: row.lap.addedLengthPerBarMm,
      });
    working.push({
      ref: `members.${index}.rebarItems.${j}.totalWeightKg`,
      formulaKey: 'planner.barWeight',
      variables: { totalLengthM: row.totalLengthM, unitWeightKgPerM: row.unitWeightKgPerM },
      result: row.totalWeightKg,
    });
  }
  return {
    memberId: m.id,
    memberLabel: m.label,
    memberType: m.memberType,
    memberCount: String(m.count.value),
    concreteGrade: m.concreteGrade.value,
    concreteVolumeM3PerMember,
    totalConcreteVolumeM3,
    ...(m.memberType === 'slab' ? { mainBarsRunAlong: m.mainBarsRunAlong } : {}),
    rebarItems,
    totalRebarWeightKg,
    totalRebarWeightTonnes: rebarTotalTonnes(totalRebarWeightKg),
  };
}

function calculate(input: Input): Result<Output> {
  const checked = validate(input.members);
  if (!checked.ok) return checked;
  const working: WorkingStep[] = [];
  const members = input.members.map((m, i) => calculateMember(m, working, i));
  const bbsItems = members.flatMap((m) => m.rebarItems);
  const invalid = bbsItems.find((row) => compare(row.calculatedCuttingLengthMm, '0') <= 0);
  if (invalid) {
    const index = members.findIndex((item) => item.rebarItems.includes(invalid));
    const field =
      invalid.group === 'dowels'
        ? 'dowels.lengthMm'
        : invalid.group === 'top'
          ? 'lengthMm'
          : 'clearCoverMm';
    return err('CIVIL_INVALID_CUT', { path: `members.${index}.${field}.value` });
  }
  const totalConcreteVolumeM3 = members.reduce((sum, m) => add(sum, m.totalConcreteVolumeM3), '0');
  const totalRebarWeightKg = members.reduce((sum, m) => add(sum, m.totalRebarWeightKg), '0');
  const notes = [messages.CIVIL_INDEPENDENT_REVIEW, messages.CIVIL_NO_CURTAILMENT];
  const warnings = [
    'CIVIL_ESTIMATION_AID_ONLY',
    'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
    'CIVIL_LOCAL_PRACTICE_VARIES',
    'CIVIL_INDEPENDENT_REVIEW',
    'CIVIL_NO_CURTAILMENT',
  ].map((code) => warning(code));
  return ok(
    {
      projectId: input.projectId,
      projectName: input.projectName,
      members,
      bbsItems,
      working,
      notes,
      totalConcreteVolumeM3,
      totalRebarWeightKg,
      totalRebarWeightTonnes: rebarTotalTonnes(totalRebarWeightKg),
      summaryByDiameter: summarizeByDiameter(bbsItems),
      summaryByMemberType: summarizeByMemberType(members),
      summaryByConcreteGrade: summarizeByConcreteGrade(members),
      provenance: {
        engineVersion: civilPackage.version,
        referenceDataVersion: 'planner-v2-is2502-1963-r3',
      },
    },
    [...warnings, ...checked.warnings],
  );
}

export const constructionPlannerV2 = defineOperation({
  id: 'civil.construction.planner',
  major: 2,
  title: 'Construction Planner v2',
  summary:
    'Planning quantities with explicit slab direction. Independent engineer review required.',
  input: plannerInput,
  params: constructionPlannerParams,
  output: plannerOutput,
  errors: [
    'CIVIL_UNKNOWN_BAR_GROUP',
    'CIVIL_AMBIGUOUS_LAP',
    'CIVIL_LEG_MISMATCH',
    'CIVIL_INVALID_CUT',
    'CIVIL_BAR_DIAMETER',
    'CIVIL_COVER_TOO_LARGE',
    'CIVIL_MISSING_INPUT',
    'CIVIL_NOT_POSITIVE',
    'CIVIL_MISSING_IS2502_K_FACTOR',
    'CIVIL_UNSUPPORTED_METHOD_A',
    'CIVIL_NO_MEMBERS_ENTERED',
  ],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: calculate,
});
