import { type ConstructionProject, exportProject } from '@mangotools/runtime';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { checkedDrawing } from './drawingFiles.ts';
import type { PlannerSession } from './plannerSession.ts';
import type { SheetMetadata } from './types.ts';

export interface DrawingEntry {
  sheet: SheetMetadata;
  file: File;
}
// Runtime export.ts packages padded base64 in JSON; calculate its exact UTF-8 size without allocating large strings.
export function drawingBundleSize(
  project: ConstructionProject,
  lengths: Map<string, number>,
): number {
  const metadata = new Blob([
    exportProject({
      ...project,
      drawings: project.drawings.map((ref) => {
        const { base64Data: _omit, ...meta } = ref as typeof ref & { base64Data?: string };
        return meta;
      }),
    }),
  ]).size;
  const propertyBytes = JSON.stringify({ base64Data: '' }).length - 1;
  return (
    metadata +
    [...lengths.values()].reduce((sum, size) => sum + propertyBytes + Math.ceil(size / 3) * 4, 0)
  );
}
function drawingReferences(project: ConstructionProject, entries: DrawingEntry[]) {
  const replacements = new Map(
    entries.map(({ sheet, file }) => [
      sheet.id,
      {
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
      },
    ]),
  );
  const prior = new Set(project.drawings.map((drawing) => drawing.id));
  return [
    ...project.drawings.map((drawing) => replacements.get(drawing.id) ?? drawing),
    ...[...replacements.values()].filter((drawing) => !prior.has(drawing.id)),
  ];
}
async function drawingLengths(
  session: PlannerSession,
  project: ConstructionProject,
  entries: DrawingEntry[],
) {
  const changed = new Set(entries.map((entry) => entry.sheet.id));
  const sizes = await Promise.all(
    project.drawings
      .filter((drawing) => !changed.has(drawing.id))
      .map(async (drawing) => {
        const data = await session.store.getDrawing(project.id, drawing.id);
        return [drawing.id, data instanceof Blob ? data.size : data?.byteLength] as const;
      }),
  );
  const lengths = new Map<string, number>();
  for (const [id, size] of sizes) if (size) lengths.set(id, size);
  for (const entry of entries) lengths.set(entry.sheet.id, entry.file.size);
  return lengths;
}
export async function attachDrawingBatch(session: PlannerSession, selected: DrawingEntry[]) {
  await session.flush();
  const project = session.project;
  if (!project) throw new Error(t.createFirst);
  const committed = await session.store.getProject(project.id);
  if (committed?.version !== project.version) throw new Error(t.drawingStaleProject);
  const entries = await Promise.all(
    selected.map(async (entry) => ({ ...entry, file: await checkedDrawing(entry.file) })),
  );
  const drawings = drawingReferences(project, entries);
  const sizes = await drawingLengths(session, project, entries);
  if (drawingBundleSize({ ...project, drawings }, sizes) > 25 * 1024 * 1024)
    throw new Error(t.drawingBundleTooLarge);
  const bytes = new Map(
    await Promise.all(
      entries.map(async (entry) => [entry.sheet.id, await entry.file.arrayBuffer()] as const),
    ),
  );
  await session.update((current) => {
    if (current.id !== project.id || current.version !== project.version)
      throw new Error(t.drawingProjectChanged);
    return { ...current, drawings };
  }, bytes);
}
