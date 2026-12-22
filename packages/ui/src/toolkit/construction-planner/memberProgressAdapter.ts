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
  | { available: true; output: MemberProgressOutput; warningCodes: string[] }
  | { available: false; errorMessage?: string };

function buildProgressInput(project: ConstructionProject) {
  const rev = project.revisions.find((r) => r.revisionNumber === project.currentRevisionNumber);
  const membersList = rev?.members ?? [];
  const calcByMember = new Map((rev?.calculationOutput?.members ?? []).map((m) => [m.memberId, m]));
  const links = project.memberLinks ?? [];
  const linkByMember = new Map(links.map((l) => [l.memberId, l]));
  const knownIds = new Set<string>();

  const members = membersList
    .filter((m) => Number.isInteger(m.count.value) && m.count.value > 0)
    .map((m) => {
      knownIds.add(m.id);
      const calc = calcByMember.get(m.id);
      const link = linkByMember.get(m.id);
      return {
        memberId: m.id,
        ...(link?.stageId ? { stageId: link.stageId } : {}),
        count: m.count.value,
        concreteM3: calc?.totalConcreteVolumeM3 ?? '0',
        steelKg: calc?.totalRebarWeightKg ?? '0',
      };
    });

  const done = links
    .filter((link) => knownIds.has(link.memberId))
    .flatMap((link) =>
      link.done
        .filter((entry) => Number.isInteger(entry.count) && entry.count > 0)
        .map((entry) => ({ memberId: link.memberId, count: entry.count })),
    );

  return { members, done };
}

export async function runMemberProgress(
  project: ConstructionProject | null,
): Promise<MemberProgressResult> {
  if (!project) return { available: false };
  const input = buildProgressInput(project);
  if (input.members.length === 0) return { available: false };
  try {
    const res = await getWorkerHost().run(OP_ID, input, {});
    if (!res.ok) return { available: false, errorMessage: res.error.code };
    const parsed = memberProgressOutputSchema.safeParse(res.value);
    if (!parsed.success) return { available: false };
    return {
      available: true,
      output: parsed.data,
      warningCodes: (res.warnings ?? []).map((w) => w.code),
    };
  } catch {
    return { available: false };
  }
}
