import { constructionPlanner } from '@mangotools/engine-civil';
import { isSiteConsistent } from './site-integrity.ts';
import type { ConstructionProject } from './types.ts';

const INVALID = 'Invalid project file: member, result or revision integrity check failed.';
function unique(values: (string | number)[]) {
  return new Set(values).size === values.length;
}
export function validateImportedProject(project: ConstructionProject): void {
  if (
    !unique(project.revisions.map((r) => r.revisionNumber)) ||
    !project.revisions.some((r) => r.revisionNumber === project.currentRevisionNumber) ||
    !unique(project.drawings.map((d) => d.id))
  )
    throw new Error(INVALID);
  if (project.site && !isSiteConsistent(project.site)) throw new Error(INVALID);
  for (const revision of project.revisions) {
    const input = constructionPlanner.input.safeParse({
      projectId: project.id,
      projectName: project.name,
      members: revision.members,
    });
    if (!input.success || !unique(revision.members.map((m) => m.id))) throw new Error(INVALID);
    if (
      revision.calculationOutput &&
      !constructionPlanner.output.safeParse(revision.calculationOutput).success
    )
      throw new Error(INVALID);
  }
}
