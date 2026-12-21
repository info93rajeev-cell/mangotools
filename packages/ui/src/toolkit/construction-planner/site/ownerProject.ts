import {
  type ConstructionProject,
  CURRENT_SCHEMA_VERSION,
  createEmptySite,
} from '@mangotools/runtime';
import { constructionPlannerStrings as t } from '../constructionPlannerStrings.ts';
import { type DrawingEntry, drawingBundleSize } from '../drawingBatch.ts';
import { checkedDrawing } from '../drawingFiles.ts';
import type { PlannerSession } from '../plannerSession.ts';
import { projectOverview } from '../projectModel.ts';
import type { OwnerWizardResult } from './OwnerSetupWizard.tsx';
import { createSiteStages, storeyCode } from './stageBuilder.ts';

async function prepareDrawingAttachments(selected: DrawingEntry[]) {
  const entries = await Promise.all(
    selected.map(async (entry) => ({ ...entry, file: await checkedDrawing(entry.file) })),
  );
  const references = entries.map(({ sheet, file }) => ({
    id: sheet.id,
    fileName: file.name,
    fileSizeBytes: file.size,
    mimeType: file.type,
    uploadedAt: sheet.uploadedAt,
    category: sheet.category,
    sheetNumber: sheet.sheetNumber,
    title: sheet.name,
    revision: sheet.revision,
    status: 'Uploaded' as const,
  }));
  const bytes = new Map(
    await Promise.all(
      entries.map(async (entry) => [entry.sheet.id, await entry.file.arrayBuffer()] as const),
    ),
  );
  const sizes = new Map(entries.map((entry) => [entry.sheet.id, entry.file.size] as const));
  return { references, bytes, sizes };
}

function overviewFloorsLabel(storeys: number): string {
  if (storeys === 1) return 'G (Ground only)';
  if (storeys <= 6) return `${storeys - 1} (G + ${storeys - 1})`;
  return storeyCode(storeys);
}

export async function installOwnerSiteProject(
  session: PlannerSession,
  input: OwnerWizardResult,
  refresh: () => Promise<void>,
): Promise<void> {
  const now = new Date().toISOString();
  const { references, bytes, sizes } = await prepareDrawingAttachments(input.drawings);
  const site = {
    ...createEmptySite('owner'),
    plan: input.plan,
    stages: createSiteStages(input.plan.storeys),
  };
  const project: ConstructionProject = {
    id: crypto.randomUUID(),
    name: input.projectName,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    version: 1,
    createdAt: now,
    updatedAt: now,
    overview: {
      ...projectOverview(null),
      projectType: 'Residential Individual House',
      floors: overviewFloorsLabel(input.plan.storeys),
    },
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt: now, comment: t.initialRevision, members: [] }],
    drawings: references,
    site,
  };
  if (drawingBundleSize(project, sizes) > 25 * 1024 * 1024) {
    throw new Error(t.drawingBundleTooLarge);
  }
  await session.install(project, bytes);
  await refresh();
}

export async function attachOwnerSitePlan(
  session: PlannerSession,
  input: OwnerWizardResult,
): Promise<void> {
  await session.flush();
  const current = session.project;
  if (!current) throw new Error(t.createFirst);
  const { references, bytes, sizes } = await prepareDrawingAttachments(input.drawings);
  const existingSizes = new Map<string, number>();
  for (const drawing of current.drawings) {
    const data = await session.store.getDrawing(current.id, drawing.id);
    const size = data instanceof Blob ? data.size : data?.byteLength;
    if (size) existingSizes.set(drawing.id, size);
  }
  for (const [id, size] of sizes) existingSizes.set(id, size);
  const combinedDrawings = [...current.drawings, ...references];
  if (
    drawingBundleSize({ ...current, drawings: combinedDrawings }, existingSizes) >
    25 * 1024 * 1024
  ) {
    throw new Error(t.drawingBundleTooLarge);
  }
  const baseSite = current.site ?? createEmptySite('owner');
  await session.update(
    (project) => ({
      ...project,
      name: input.projectName || project.name,
      drawings: [...project.drawings, ...references],
      site: {
        ...baseSite,
        role: 'owner',
        plan: input.plan,
        stages: baseSite.stages.length ? baseSite.stages : createSiteStages(input.plan.storeys),
      },
    }),
    bytes,
  );
}
