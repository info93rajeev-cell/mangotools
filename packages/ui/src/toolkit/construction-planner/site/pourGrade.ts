/** The concrete grade of a pour: what a person chose for it, else what the saved parts say. */
import type { ConstructionProject, SiteStage } from '@mangotools/runtime';
import { currentRevision } from '../projectModel.ts';
import { CUBE_STAGES } from './pourChecks.ts';

const PARTS_IN: Readonly<Record<string, readonly string[]>> = {
  footing: ['footing'],
  'slab-concrete': ['beam', 'slab'],
};

const strength = (grade: string) => Number(/^M(\d{2,3})$/.exec(grade)?.[1] ?? 0);

/** The highest grade among the saved parts of this pour. A lower one would pass weak concrete. */
export function gradeFromParts(
  project: ConstructionProject,
  stage: Pick<SiteStage, 'templateId'>,
): string | undefined {
  const kinds = PARTS_IN[stage.templateId] ?? [];
  return (currentRevision(project)?.members ?? [])
    .filter((member) => kinds.includes(member.memberType))
    .map((member) => String(member.concreteGrade?.value ?? '').trim())
    .filter((grade) => strength(grade) > 0)
    .sort((a, b) => strength(b) - strength(a))[0];
}

/** Stages with the grade filled in where the parts give it. Nothing of this is saved. */
export function gradedStages(project: ConstructionProject): SiteStage[] {
  return (project.site?.stages ?? []).map((stage) => {
    if (stage.concreteGrade || !CUBE_STAGES.includes(stage.templateId)) return stage;
    const grade = gradeFromParts(project, stage);
    return grade ? { ...stage, concreteGrade: grade } : stage;
  });
}
