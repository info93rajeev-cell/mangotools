import { constructionPlanner, constructionPlannerV2 } from '@mangotools/engine-civil';
import { isSiteConsistent } from './site-integrity.ts';
import type { ConstructionProject, ProjectRevision } from './types.ts';

const INVALID = 'Invalid project file: member, result or revision integrity check failed.';
function unique(values: (string | number)[]) {
  return new Set(values).size === values.length;
}
function checkRevision(project: ConstructionProject, revision: ProjectRevision) {
  const v2 = revision.plannerVersion === 2;
  const operation = v2 ? constructionPlannerV2 : constructionPlanner;
  const input = operation.input.safeParse({
    projectId: project.id,
    projectName: project.name,
    members: revision.members,
  });
  const ids = revision.members.map((m) => m.id);
  if (!input.success || !unique(ids)) throw new Error(INVALID);
  if (Object.keys(revision.memberQueries ?? {}).some((key) => !ids.includes(key)))
    throw new Error(INVALID);
  // The worker accepts tracked choices too. Stored revisions use the parsed string choices.
  if (
    v2 &&
    revision.members.some((m) =>
      [m.mainBarsRunAlong, m.hangerEnds, m.dowels?.bend].some(
        (x) => x !== undefined && typeof x !== 'string',
      ),
    )
  )
    throw new Error(INVALID);
  const output = revision.calculationOutput;
  if (!output) return;
  const saved = v2 ? { ...output, provenance: revision.provenance } : output;
  if (!operation.output.safeParse(saved).success) throw new Error(INVALID);
}
export function validateImportedProject(project: ConstructionProject): void {
  if (
    !unique(project.revisions.map((r) => r.revisionNumber)) ||
    !project.revisions.some((r) => r.revisionNumber === project.currentRevisionNumber) ||
    !unique(project.drawings.map((d) => d.id))
  )
    throw new Error(INVALID);
  if (project.site && !isSiteConsistent(project.site)) throw new Error(INVALID);
  for (const revision of project.revisions) checkRevision(project, revision);
}
