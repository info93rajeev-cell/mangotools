import { type ConstructionProject, getWorkerHost } from '@mangotools/runtime';
import type { MemberInput } from './memberDraft.ts';
import { memberStrings as t } from './memberStrings.ts';
import type { PlannerSession } from './plannerSession.ts';

import { currentRevision } from './projectModel.ts';
import { revisionComment } from './revisionComment.ts';

type Revision = ConstructionProject['revisions'][number];
type WorkerOutput = NonNullable<Revision['calculationOutput']> & Pick<Revision, 'provenance'>;
export async function saveMemberRevision(
  session: PlannerSession,
  members: MemberInput[],
  memberQueries: Record<string, string> = {},
) {
  await session.flush();
  const project = session.project;
  if (!project) throw new Error(t.noProject);
  await session.update(await prepareMemberRevision(project, members, memberQueries));
}

export async function prepareMemberRevision(
  project: ConstructionProject,
  members: MemberInput[],
  memberQueries: Record<string, string> = {},
) {
  if (!project.name.trim()) throw new Error(t.nameRequired);
  const result = members.length ? await calculate(project, members, memberQueries) : {};
  const revisionNumber = Math.max(...project.revisions.map((r) => r.revisionNumber)) + 1;
  const previous = currentRevision(project);
  const scheduleSources = previous?.scheduleSources?.filter((s) =>
    members.some(
      (m) =>
        m.id === s.memberId &&
        JSON.stringify(m) === JSON.stringify(previous.members.find((old) => old.id === m.id)),
    ),
  );
  const revision: Revision = {
    ...(scheduleSources?.length ? { scheduleSources } : {}),
    revisionNumber,
    ...result,
    createdAt: new Date().toISOString(),
    comment: revisionComment(currentRevision(project)?.members ?? [], members),
    members,
  };
  return (current: ConstructionProject) => {
    if (
      current.id !== project.id ||
      current.currentRevisionNumber !== project.currentRevisionNumber
    )
      throw new Error(t.changed);
    return {
      ...current,
      currentRevisionNumber: revisionNumber,
      revisions: [...current.revisions, revision],
    };
  };
}

async function calculate(
  project: ConstructionProject,
  members: MemberInput[],
  memberQueries: Record<string, string>,
) {
  const result = await getWorkerHost().run(
    'civil.construction.planner@2',
    {
      projectId: project.id,
      projectName: project.name,
      members,
    },
    {},
  );
  if (!result.ok) throw new Error(`${t.failure} (${result.error.code})`);
  // The runtime worker validates the registered operation's output schema.
  const { provenance, ...output } = result.value as WorkerOutput;
  if (output.bbsItems.some((item) => Number(item.singleBarCuttingLengthMm) <= 0))
    throw new Error(t.invalidResult);
  return {
    plannerVersion: 2 as const,
    memberQueries,
    calculationOutput: output,
    ...(provenance && { provenance }),
  };
}
