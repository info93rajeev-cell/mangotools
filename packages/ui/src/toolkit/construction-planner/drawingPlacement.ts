import { type BuildPart, type ConstructionProject, getWorkerHost } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { z } from 'zod';
import { extractPdfTextItems } from './drawingPartTags.ts';
import type { MemberInput } from './memberDraft.ts';
import { currentRevision } from './projectModel.ts';
import { linkRooms } from './roomLinks.ts';

const axis = z.enum(['x', 'y']);
const line = z.object({
  axis,
  label: z.string(),
  positionMm: z.string().nullable(),
  pagePosition: z.number(),
});
const layout = z.object({
  ready: z.boolean(),
  lines: z.array(line),
  spacing: z.array(
    z.object({
      axis,
      from: z.string(),
      to: z.string(),
      distanceMm: z.string().nullable(),
      source: z.string(),
    }),
  ),
  issues: z.array(z.object({ axis, label: z.string(), reason: z.string() })),
});
const position = z.int().min(-1000000).max(1000000);
const size = z.int().min(1).max(1000000);
const box = z.object({ x: position, y: position, z: position, dx: size, dy: size, dz: size });
const placement = z.object({
  placed: z.array(z.object({ id: z.string(), box })),
  unplaced: z.array(z.object({ id: z.string(), reason: z.string() })),
  clashes: z.array(z.object({ id: z.string(), writtenMm: z.string(), clearMm: z.string() })),
});
export type Layout = z.infer<typeof layout>;
export type Placement = z.infer<typeof placement>;
export type Fields = Record<string, string>;

export async function readPage(pdf: PDFDocumentProxy, page: number) {
  const items = await extractPdfTextItems(pdf, page);
  const viewport = (await pdf.getPage(page)).getViewport({ scale: 1 });
  return { items, pageWidth: viewport.width, pageHeight: viewport.height };
}
export type TextPage = Awaited<ReturnType<typeof readPage>>;
export const gapKey = (g: Layout['spacing'][number]) => [g.axis, g.from, g.to].join('-');
export async function readLayout(page: TextPage, previous?: Layout, fields: Fields = {}) {
  const spacing = previous?.spacing
    .filter((g) => fields[gapKey(g)])
    .map((g) => ({
      axis: g.axis,
      from: g.from,
      to: g.to,
      distanceMm: fields[gapKey(g)],
    }));
  const result = await getWorkerHost().run(
    'civil.drawing.grid-layout@1',
    { ...page, corrections: { spacing } },
    {},
  );
  if (!result.ok) throw Error(result.error.code);
  return layout.parse(result.value);
}

const match = (label: string) => label.toUpperCase().replace(/[ -]/g, '');
function sizes(m: MemberInput) {
  const dims: Fields = {};
  for (const field of ['widthMm', 'depthMm', 'heightMm', 'lengthMm', 'thicknessMm'] as const) {
    if (!(field in m)) continue;
    const input = Object.entries(m).find(([key]) => key === field)?.[1];
    if (
      input &&
      typeof input === 'object' &&
      'value' in input &&
      Number.isSafeInteger(input.value) &&
      Number(input.value) > 0
    )
      dims[field] = String(input.value);
  }
  return { mark: m.label.trim(), kind: m.memberType, ...dims };
}
function sourceBox(p: BuildPart) {
  if (!p.source) return undefined;
  const { x, y, width, height } = p.source;
  return { x, y, width, height };
}
export function modelInput(
  project: ConstructionProject,
  parts: BuildPart[],
  level: number,
  grid: Layout,
  fields: Fields,
) {
  const ids = new Set(parts.map((p) => p.id));
  const marks = new Set(parts.map((p) => match(p.mark)));
  const members =
    currentRevision(project)
      ?.members.filter((m) => marks.has(match(m.label)) && m.label.trim().length <= 60)
      .map(sizes) ?? [];
  const supports = project.buildModel?.parts
    .filter((p) => p.kind === 'column' && p.confirmed && p.level === level && !ids.has(p.id))
    .flatMap((p) => p.boxes.map((box) => ({ level, box })));
  const { floorTopMm, storeyHeightMm, beamTopMm, foundationDepthMm } = fields;
  const levels = level === -1 ? [] : [{ level, floorTopMm, storeyHeightMm, beamTopMm }];
  return {
    grid: { confirmed: grid.ready, lines: grid.lines },
    levels,
    foundationDepthMm: foundationDepthMm || undefined,
    members,
    supports,
    parts: parts.map((p) => ({
      id: p.id,
      mark: p.mark,
      kind: p.kind,
      level: p.level,
      confirmed: p.confirmed,
      box: sourceBox(p),
    })),
  };
}
export async function checkPositions(input: ReturnType<typeof modelInput>) {
  const r = await getWorkerHost().run('civil.building.part-boxes@1', input, {});
  if (!r.ok) throw Error(r.error.code);
  return placement.parse(r.value);
}
export function applyPositions(
  project: ConstructionProject,
  snapshot: ConstructionProject,
  result: Placement,
) {
  const model = project.buildModel;
  if (
    !model ||
    project.id !== snapshot.id ||
    JSON.stringify(project.sheetHeights) !== JSON.stringify(snapshot.sheetHeights) ||
    project.currentRevisionNumber !== snapshot.currentRevisionNumber ||
    JSON.stringify(model.parts) !== JSON.stringify(snapshot.buildModel?.parts)
  )
    throw Error('STALE');
  const boxes = new Map(result.placed.map((p) => [p.id, p.box]));
  const parts = model.parts.map((p) => {
    const next = boxes.get(p.id);
    return p.confirmed && next ? { ...p, boxes: [next] } : p;
  });
  return {
    ...project,
    buildModel: { ...model, parts: linkRooms(parts, model.rooms, new Set(boxes.keys())) },
  };
}
