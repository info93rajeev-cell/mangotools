import { type ConstructionProject, getWorkerHost } from '@mangotools/runtime';
import { z } from 'zod';

const OP_ID = 'estimate.site.member-progress@1';

const pieces = z.int().nonnegative();
const measured = z.string().regex(/^\d+\.\d{3}$/);

const memberTotalsSchema = z.strictObject({
  count: pieces,
  done: pieces,
  remaining: pieces,
  percent: z.string().regex(/^\d+\.\d{2}$/),
  concreteDoneM3: measured,
  concreteRemainingM3: measured,
  steelDoneKg: measured,
  steelRemainingKg: measured,
});

const stageProgressSchema = memberTotalsSchema.extend({ stageId: z.string() });
const memberProgressSchema = stageProgressSchema.extend({ memberId: z.string() });

const memberProgressOutputSchema = z.strictObject({
  members: z.array(memberProgressSchema),
  stages: z.array(stageProgressSchema),
  overall: memberTotalsSchema,
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});

export type MemberProgressItem = z.infer<typeof memberProgressSchema>;
export type StageProgressItem = z.infer<typeof stageProgressSchema>;
export type MemberProgressTotals = z.infer<typeof memberTotalsSchema>;
export type MemberProgressOutput = z.infer<typeof memberProgressOutputSchema>;

export type MemberProgressResult =
  | {
      available: true;
      output: MemberProgressOutput;
      uncalculatedMemberIds: string[];
      warningCodes: string[];
    }
  | { available: false; uncalculatedMemberIds: string[]; errorMessage?: string };

function buildProgressInput(project: ConstructionProject) {
  const rev = project.revisions.find((r) => r.revisionNumber === project.currentRevisionNumber);
  const membersList = rev?.members ?? [];
  const calcByMember = new Map((rev?.calculationOutput?.members ?? []).map((m) => [m.memberId, m]));
  const links = project.memberLinks ?? [];
  const linkByMember = new Map(links.map((l) => [l.memberId, l]));
  const calculatedIds = new Set<string>();
  const uncalculatedMemberIds: string[] = [];

  const members = membersList
    .filter((m) => Number.isInteger(m.count.value) && m.count.value > 0)
    .flatMap((m) => {
      const calc = calcByMember.get(m.id);
      if (!calc) {
        uncalculatedMemberIds.push(m.id);
        return [];
      }
      calculatedIds.add(m.id);
      const link = linkByMember.get(m.id);
      return [
        {
          memberId: m.id,
          ...(link?.stageId ? { stageId: link.stageId } : {}),
          count: m.count.value,
          concreteM3: calc.totalConcreteVolumeM3,
          steelKg: calc.totalRebarWeightKg,
        },
      ];
    });

  const done = links
    .filter((link) => calculatedIds.has(link.memberId))
    .flatMap((link) =>
      link.done
        .filter((entry) => Number.isInteger(entry.count) && entry.count > 0)
        .map((entry) => ({ memberId: link.memberId, count: entry.count })),
    );

  return { members, done, uncalculatedMemberIds };
}

export async function runMemberProgress(
  project: ConstructionProject | null,
): Promise<MemberProgressResult> {
  if (!project) return { available: false, uncalculatedMemberIds: [] };
  const { members, done, uncalculatedMemberIds } = buildProgressInput(project);
  if (members.length === 0) return { available: false, uncalculatedMemberIds };
  try {
    const res = await getWorkerHost().run(OP_ID, { members, done }, {});
    if (!res.ok) {
      return { available: false, uncalculatedMemberIds, errorMessage: res.error.code };
    }
    const parsed = memberProgressOutputSchema.safeParse(res.value);
    if (!parsed.success) return { available: false, uncalculatedMemberIds };
    return {
      available: true,
      output: parsed.data,
      uncalculatedMemberIds,
      warningCodes: (res.warnings ?? []).map((w) => w.code),
    };
  } catch {
    return { available: false, uncalculatedMemberIds };
  }
}
