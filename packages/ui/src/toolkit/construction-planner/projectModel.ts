import {
  type ConstructionProject,
  CURRENT_SCHEMA_VERSION,
  type ProjectOverview,
} from '@mangotools/runtime';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { formatPlannerDate } from './quantityFormat.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { ProjectSummaryMetrics, RecentWorkItem, SheetMetadata } from './types.ts';

export function projectOverview(project: ConstructionProject | null): ProjectOverview {
  return (
    project?.overview ?? {
      location: '',
      projectType: '',
      floors: '',
      sitePortion: '',
      unitSystem: 'Metric (m, mm, kg, m³)',
      concreteStandard: 'IS 456 : 2000',
      rebarStandard: 'IS 1786 : 2008 (Fe 500)',
    }
  );
}
export function createEmptyProject(id: string, now: string): ConstructionProject {
  return {
    id,
    name: t.newProjectName,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    version: 1,
    createdAt: now,
    updatedAt: now,
    overview: projectOverview(null),
    currentRevisionNumber: 1,
    drawings: [],
    revisions: [{ revisionNumber: 1, createdAt: now, comment: t.initialRevision, members: [] }],
  };
}
export function currentRevision(project: ConstructionProject | null) {
  return project?.revisions.find(
    (revision) => revision.revisionNumber === project.currentRevisionNumber,
  );
}
export function projectMetrics(
  project: ConstructionProject | null,
  lang: SiteLanguage = 'en',
): ProjectSummaryMetrics {
  const rev = currentRevision(project);
  const counts = { footing: 0, column: 0, beam: 0, slab: 0 };
  for (const member of rev?.members ?? []) {
    const count = member.count?.value;
    if (member.memberType in counts && Number.isFinite(count) && count > 0)
      counts[member.memberType] += count;
  }
  return {
    totalMembers: Object.values(counts).reduce((sum, count) => sum + count, 0),
    pendingDrawings:
      project?.drawings.filter((drawing) => drawing.status !== 'Uploaded').length ?? 0,
    lastRevision: rev
      ? `${rev.revisionNumber} · ${formatPlannerDate(rev.createdAt, false, lang)}`
      : t.noRevision,
    status: rev?.calculationOutput ? 'In Progress' : 'Draft',
    footingsCount: counts.footing,
    columnsCount: counts.column,
    beamsCount: counts.beam,
    slabsCount: counts.slab,
  };
}
export function projectSheets(
  project: ConstructionProject | null,
  attached = new Set<string>(),
): SheetMetadata[] {
  return (
    project?.drawings.map((d) => ({
      id: d.id,
      name: d.title ?? d.fileName,
      category: d.category ?? 'structural',
      sheetNumber: d.sheetNumber ?? '',
      revision: d.revision ?? '',
      sizeBytes: d.fileSizeBytes,
      uploadedAt: d.uploadedAt,
      status: attached.has(d.id) ? 'Uploaded' : 'Pending',
    })) ?? []
  );
}
export function projectRecentWork(project: ConstructionProject | null): RecentWorkItem[] {
  const rev = currentRevision(project);
  return (
    rev?.members.map((m) => ({
      id: m.id,
      name: m.label,
      memberType: m.memberType,
      portion: project?.overview?.sitePortion ?? '',
      lastUpdated: rev.createdAt,
      status: rev.calculationOutput ? 'Calculated' : 'Draft',
    })) ?? []
  );
}
