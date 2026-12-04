import type { ConstructionProject, ProjectOverview } from '@mangotools/runtime';
import { reportStrings as t } from './reportStrings.ts';

export function printOverview(overview: ProjectOverview): string[][] {
  return [
    [t.location, overview.location],
    [t.projectType, overview.projectType],
    [t.floors, overview.floors],
    [t.standards, [overview.concreteStandard, overview.rebarStandard].filter(Boolean).join(', ')],
  ].filter(([, value]) => value.trim());
}
export function printPageRules(): string {
  return `@page { size: A4 landscape; margin: 12mm 10mm 16mm;
    @bottom-right { content: ${JSON.stringify(`${t.page} `)} counter(page) ${JSON.stringify(` ${t.of} `)} counter(pages); font: 9pt sans-serif; color: #000; }
  }`;
}

export const PROVENANCE_COLUMNS = [t.engineVersion, t.referenceDataVersion] as const;

export function revisionProvenanceValues(revision: ConstructionProject['revisions'][number]) {
  const provenance = revision.provenance;
  return [
    provenance?.engineVersion ?? t.versionNotRecorded,
    provenance?.referenceDataVersion ?? t.versionNotRecorded,
  ] as const;
}

export function printProvenance(revision: ConstructionProject['revisions'][number]) {
  const values = revisionProvenanceValues(revision);
  return PROVENANCE_COLUMNS.map((label, index) => [label, values[index]] as const);
}
