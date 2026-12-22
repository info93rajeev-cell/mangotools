import type { BuildModel, BuildPart, BuildPartKind, DrawingMark } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';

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
  level: number;
  source: DrawingMark;
}

export interface FindPartsResult {
  status: 'found' | 'none' | 'no-text';
  proposals: ProposedPart[];
}

const MARK_PATTERN = /^([FCBSDWV])(\d{1,3}[A-Z]?)$/;

const SCHEDULE_KEYWORDS = [
  'SCHEDULE',
  'SIZE',
  'MAIN',
  'STIRRUP',
  'REINF',
  'BAR',
  'DEPTH',
  'THICKNESS',
  'WIDTH',
  'NOS',
  'QTY',
  'TABLE',
  'SUMMARY',
  'NOTES',
];

function kindFromPrefix(prefix: string): BuildPartKind | null {
  if (prefix === 'F') return 'footing';
  if (prefix === 'C') return 'column';
  if (prefix === 'B') return 'beam';
  if (prefix === 'S') return 'slab';
  if (prefix === 'D') return 'door';
  if (prefix === 'W' || prefix === 'V') return 'window';
  return null;
}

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
    const h = Math.max(8, Math.abs(raw.height || raw.transform[3] || 10));
    const w = Math.max(12, Math.abs(raw.width || text.length * h * 0.55));
    const x = clamp01(tx / Math.max(1, viewport.width));
    const y = clamp01(1 - (ty + h) / Math.max(1, viewport.height));
    items.push({
      text,
      x,
      y,
      width: clamp01(w / Math.max(1, viewport.width)),
      height: clamp01(h / Math.max(1, viewport.height)),
    });
  }
  return items;
}

function findScheduleRegions(items: PdfTextItemBox[]): Array<{ minY: number; maxY: number }> {
  const headers = items.filter((item) => {
    const upper = item.text.toUpperCase();
    return SCHEDULE_KEYWORDS.some((kw) => upper.includes(kw)) && item.text.length >= 4;
  });
  const scheduleAnchors = headers.filter((h) => h.text.toUpperCase().includes('SCHEDULE'));
  if (!scheduleAnchors.length) return [];
  return scheduleAnchors.map((h) => ({ minY: Math.max(0, h.y - 0.02), maxY: 1 }));
}

function isInSchedule(
  item: PdfTextItemBox,
  regions: Array<{ minY: number; maxY: number }>,
): boolean {
  return regions.some((r) => item.y >= r.minY && item.y <= r.maxY);
}

/** Local LM-2 mark detector. Ready to swap to Codex's civil.drawing.part-tags@1 once merged. */
export function findProposedPartsFromText(
  items: PdfTextItemBox[],
  drawingId: string,
  page: number,
  level = 0,
): FindPartsResult {
  if (items.length < 3) {
    return { status: 'no-text', proposals: [] };
  }
  const scheduleRegions = findScheduleRegions(items);
  const seen = new Set<string>();
  const proposals: ProposedPart[] = [];

  for (const item of items) {
    if (isInSchedule(item, scheduleRegions)) continue;
    const token = item.text.trim().toUpperCase();
    const match = MARK_PATTERN.exec(token);
    if (!match) continue;
    const prefix = match[1];
    const kind = prefix ? kindFromPrefix(prefix) : null;
    if (!kind) continue;
    const key = `${kind}:${token}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const padX = Math.max(0.015, item.width * 0.5);
    const padY = Math.max(0.015, item.height * 0.5);
    const x = clamp01(item.x - padX * 0.4);
    const y = clamp01(item.y - padY * 0.4);
    proposals.push({
      id: `prop-${drawingId}-p${page}-${token}`,
      mark: token,
      kind,
      level,
      source: {
        drawingId,
        page,
        x,
        y,
        width: Math.min(1 - x, Math.max(0.03, item.width + padX)),
        height: Math.min(1 - y, Math.max(0.025, item.height + padY)),
      },
    });
  }

  return { status: proposals.length ? 'found' : 'none', proposals };
}

export function acceptProposalsIntoModel(
  current: BuildModel | undefined,
  proposals: ProposedPart[],
): BuildModel {
  const base: BuildModel = current ?? { rooms: [], parts: [] };
  const existingKeys = new Set(base.parts.map((p) => `${p.kind}:${p.mark.toUpperCase()}`));
  const added: BuildPart[] = [];
  for (const prop of proposals) {
    const key = `${prop.kind}:${prop.mark.toUpperCase()}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    added.push({
      id: `${prop.kind}-${prop.mark}@${prop.level}`,
      mark: prop.mark,
      kind: prop.kind,
      level: prop.level,
      roomIds: [],
      source: prop.source,
      boxes: [],
      confirmed: true,
      log: [],
    });
  }
  return { ...base, parts: [...base.parts, ...added] };
}
