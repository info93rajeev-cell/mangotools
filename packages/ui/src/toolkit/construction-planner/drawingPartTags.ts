import {
  type BuildModel,
  type BuildPart,
  type BuildPartKind,
  type DrawingMark,
  getWorkerHost,
} from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { z } from 'zod';

export interface PdfTextItemBox {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProposedPart {
  id: string;
  mark: string;
  kind: BuildPartKind;
  source: DrawingMark;
}

export interface FindPartsResult {
  status: 'found' | 'none' | 'no-text';
  proposals: ProposedPart[];
}

const OPERATION = 'civil.drawing.part-tags@1';
const fraction = z.number();
const tagsSchema = z.object({
  proposals: z.array(
    z.object({
      mark: z.string(),
      kind: z.string(),
      box: z.object({ x: fraction, y: fraction, width: fraction, height: fraction }),
    }),
  ),
});

/** Kinds the build model can hold. Stairs are left to the person for now. */
const PART_KINDS: Readonly<Record<string, BuildPartKind>> = {
  footing: 'footing',
  column: 'column',
  beam: 'beam',
  slab: 'slab',
  door: 'door',
  window: 'window',
  ventilator: 'window',
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export async function extractPdfTextItems(
  doc: PDFDocumentProxy,
  pageNumber: number,
): Promise<PdfTextItemBox[]> {
  const safePage = Math.max(1, Math.min(doc.numPages, pageNumber));
  const pdfPage = await doc.getPage(safePage);
  const viewport = pdfPage.getViewport({ scale: 1 });
  const content = await pdfPage.getTextContent();
  const items: PdfTextItemBox[] = [];
  for (const raw of content.items) {
    if (!('str' in raw)) continue;
    const text = raw.str.trim();
    if (!text) continue;
    const tx = raw.transform[4] ?? 0;
    const ty = raw.transform[5] ?? 0;
    const h = Math.abs(raw.height || raw.transform[3] || 0);
    const w = Math.abs(raw.width);
    const x = clamp01(tx / Math.max(1, viewport.width));
    const y = clamp01(1 - (ty + h) / Math.max(1, viewport.height));
    items.push({
      text,
      x,
      y,
      width: Math.min(1 - x, clamp01(w / Math.max(1, viewport.width))),
      height: Math.min(1 - y, clamp01(h / Math.max(1, viewport.height))),
    });
  }
  return items;
}

/** Room to tap around the printed mark. */
function tapArea(box: Omit<PdfTextItemBox, 'text'>) {
  const padX = Math.max(0.015, box.width * 0.5);
  const padY = Math.max(0.015, box.height * 0.5);
  const x = clamp01(box.x - padX * 0.5);
  const y = clamp01(box.y - padY * 0.5);
  return {
    x,
    y,
    width: Math.min(1 - x, box.width + padX),
    height: Math.min(1 - y, box.height + padY),
  };
}

/** A sheet called S-01 prints its own number as a title. That is not a slab. */
function isSheetCode(mark: string, sheetNumber: string): boolean {
  const code = sheetNumber.trim().toUpperCase();
  return /^[A-Z]+-\d{2,}[A-Z]?$/.test(code) && mark.trim().toUpperCase() === code;
}

/** Every printed mark is its own part: four beams marked B1 give four proposals. */
export async function findProposedParts(
  items: PdfTextItemBox[],
  drawingId: string,
  page: number,
  pageSize: { width: number; height: number },
  sheetNumber = '',
): Promise<FindPartsResult> {
  if (!items.length) return { status: 'no-text', proposals: [] };
  const input = { pageWidth: pageSize.width, pageHeight: pageSize.height, items };
  const result = await getWorkerHost().run(OPERATION, input, {});
  if (!result.ok) throw new Error(result.error.code);
  const proposals = tagsSchema.parse(result.value).proposals.flatMap((tag, index) => {
    const kind = PART_KINDS[tag.kind];
    if (!kind || isSheetCode(tag.mark, sheetNumber)) return [];
    const source = { drawingId, page, ...tapArea(tag.box) };
    return [{ id: `${kind}-${drawingId}-p${page}-${index}`, mark: tag.mark, kind, source }];
  });
  return { status: proposals.length ? 'found' : 'none', proposals };
}

/** One sheet can serve several floors, so the floor is part of what makes a part unique. */
export function acceptProposalsIntoModel(
  current: BuildModel | undefined,
  proposals: ProposedPart[],
  level: number | number[],
): BuildModel {
  if (Array.isArray(level)) {
    const base: BuildModel = current ?? { rooms: [], parts: [] };
    return [...new Set(level)].reduce(
      (model, l) => acceptProposalsIntoModel(model, proposals, l),
      base,
    );
  }
  const base: BuildModel = current ?? { rooms: [], parts: [] };
  const existing = new Set(base.parts.map((part) => part.id));
  const added = proposals.flatMap((prop): BuildPart[] => {
    const partLevel = prop.kind === 'footing' ? -1 : level;
    const id = `${prop.id}@${partLevel}`;
    if (existing.has(id)) return [];
    existing.add(id);
    const { mark, kind, source } = prop;
    return [
      {
        id,
        mark,
        kind,
        level: partLevel,
        roomIds: [],
        source,
        boxes: [],
        confirmed: true,
        log: [],
      },
    ];
  });
  if (base.parts.length + added.length > 5000) throw new RangeError('PART_LIMIT');
  return { ...base, parts: [...base.parts, ...added] };
}
