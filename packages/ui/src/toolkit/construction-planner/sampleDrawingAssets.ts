import type { DrawingMark, MemberSiteLink, SiteStage } from '@mangotools/runtime';
import { SAMPLE_SHEETS } from './sampleData.ts';
import { createSiteStages } from './site/stageBuilder.ts';
import type { SheetMetadata } from './types.ts';

const PAGE_W = 842;
const PAGE_H = 595;

const enc = new TextEncoder();

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function pdfRect(x: number, y: number, w: number, h: number, op: 'S' | 'B' | 'f' = 'S'): string {
  return `${x} ${y} ${w} ${h} re ${op}\n`;
}

function pdfLine(x1: number, y1: number, x2: number, y2: number): string {
  return `${x1} ${y1} m ${x2} ${y2} l S\n`;
}

function pdfText(x: number, y: number, size: number, text: string, bold = false): string {
  const font = bold ? '/F2' : '/F1';
  return `BT ${font} ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET\n`;
}

/** Coordinates in normalized top-left drawing fractions matching S-01 / S-02 / S-03 / A-01 / A-02. */
export const SAMPLE_PLAN_MARKS: Record<string, DrawingMark[]> = {
  'f1-footing-set': [
    { drawingId: 's-01', page: 1, x: 0.145, y: 0.19, width: 0.15, height: 0.19 },
    { drawingId: 's-01', page: 1, x: 0.37, y: 0.19, width: 0.15, height: 0.19 },
  ],
  'c3-column-cage': [
    { drawingId: 's-04', page: 1, x: 0.19, y: 0.24, width: 0.08, height: 0.11 },
    { drawingId: 'a-01', page: 1, x: 0.19, y: 0.24, width: 0.08, height: 0.11 },
  ],
  'b7-beam-design': [{ drawingId: 's-02', page: 1, x: 0.2, y: 0.51, width: 0.36, height: 0.07 }],
  's2-slab-zone': [
    { drawingId: 's-02', page: 1, x: 0.44, y: 0.24, width: 0.28, height: 0.3 },
    { drawingId: 'a-02', page: 1, x: 0.44, y: 0.24, width: 0.28, height: 0.3 },
  ],
};

function sheetBorderOps(sheet: SheetMetadata): string {
  let out = '1 w 0.85 0.90 0.96 RG 0.98 0.99 1.0 rg\n';
  out += pdfRect(20, 20, PAGE_W - 40, PAGE_H - 40, 'B');
  out += '0.11 0.22 0.45 RG 0.92 0.95 1.0 rg\n';
  out += pdfRect(30, 30, PAGE_W - 60, 56, 'B');
  out += '0.07 0.11 0.22 rg\n';
  out += pdfText(44, 62, 13, `${sheet.sheetNumber} — ${sheet.name} (${sheet.revision})`, true);
  out += pdfText(
    44,
    42,
    10,
    'SAMPLE (UDAHARAN) · ORIGINAL SCHEMATIC · Verify dimensions with structural engineer',
  );
  out += pdfText(630, 48, 9, `Category: ${sheet.category.toUpperCase()}`, true);
  return out;
}

function gridAndBayOps(cols: number[], rows: number[]): string {
  let out = '0.65 w [4 4] 0 d 0.45 0.58 0.78 RG\n';
  for (const x of cols) out += pdfLine(x, 120, x, 485);
  for (const y of rows) out += pdfLine(100, y, 710, y);
  out += '[] 0 d 0.12 0.28 0.58 rg\n';
  cols.forEach((x, idx) => {
    out += pdfText(x - 4, 500, 11, `${idx + 1}`, true);
  });
  rows.forEach((y, idx) => {
    out += pdfText(80, y - 4, 11, String.fromCharCode(65 + idx), true);
  });
  return out;
}

function structuralPlanOps(sheet: SheetMetadata, cols: number[], rows: number[]): string {
  let out = gridAndBayOps(cols, rows);
  if (sheet.id === 's-01') {
    out += '1.2 w 0.15 0.39 0.92 RG 0.87 0.93 1.0 rg\n';
    for (const x of cols) {
      for (const y of rows) {
        out += pdfRect(x - 28, y - 24, 56, 48, 'B');
        out += '0.09 0.25 0.65 rg\n';
        out += pdfText(x - 10, y + 6, 8, 'F1', true);
      }
    }
    return out;
  }
  if (sheet.id === 's-02' || sheet.id === 's-03' || sheet.id === 'a-02') {
    out += '0.9 w 0.15 0.39 0.92 RG 0.93 0.97 1.0 rg\n';
    out += pdfRect(380, 260, 220, 170, 'B');
    out += '1.8 w 0.08 0.25 0.65 RG\n';
    out += pdfLine(170, 270, 470, 270);
    out += '0.08 0.25 0.65 rg\n';
    out += pdfText(295, 278, 10, 'B7 (230 x 450)', true);
    out += pdfText(445, 345, 11, 'S2 SLAB ZONE (150 mm)', true);
  }
  out += '1 w 0.12 0.20 0.35 RG 0.14 0.39 0.92 rg\n';
  for (const x of cols) {
    for (const y of rows) {
      out += pdfRect(x - 8, y - 10, 16, 20, 'B');
    }
  }
  out += '0.07 0.11 0.22 rg\n';
  out += pdfText(cols[0] + 12, rows[rows.length - 1] - 12, 9, 'C3 (300 x 450)', true);
  return out;
}

function architecturalPlanOps(_sheet: SheetMetadata, cols: number[], rows: number[]): string {
  let out = gridAndBayOps(cols, rows);
  out += '1.6 w 0.09 0.16 0.30 RG 0.96 0.98 1.0 rg\n';
  out += pdfRect(cols[0], rows[0], cols[3] - cols[0], rows[2] - rows[0], 'B');
  out += '1 w 0.22 0.34 0.56 RG\n';
  out += pdfLine(cols[1], rows[0], cols[1], rows[2]);
  out += pdfLine(cols[0], rows[1], cols[3], rows[1]);
  out += '0.08 0.15 0.30 rg\n';
  out += pdfText(cols[0] + 18, rows[1] + 55, 11, 'Main Hall', true);
  out += pdfText(cols[1] + 18, rows[1] + 55, 11, 'Office (S2)', true);
  out += pdfText(cols[0] + 18, rows[0] + 50, 10, 'Lobby / Entry', false);
  out += pdfText(cols[2] + 18, rows[0] + 50, 10, 'Stair Core UP', false);
  out += '0.14 0.39 0.92 rg\n';
  for (const x of cols) {
    for (const y of rows) out += pdfRect(x - 6, y - 8, 12, 16, 'f');
  }
  return out;
}

function detailOps(sheet: SheetMetadata): string {
  let out = '1.4 w 0.15 0.35 0.78 RG 0.95 0.98 1.0 rg\n';
  out += pdfRect(120, 160, 260, 260, 'B');
  out += '2 w 0.80 0.22 0.15 RG\n';
  out += pdfRect(140, 180, 220, 220, 'S');
  out += '0.08 0.15 0.30 rg\n';
  out += pdfText(140, 445, 12, `${sheet.name} - Schematic Reinforcement Detail`, true);
  out += pdfText(440, 340, 11, 'Rebar hooks & stirrup layout per user input.', false);
  out += pdfText(440, 315, 10, 'Confirm bar lap lengths with licensed engineer.', false);
  return out;
}

function buildContentStream(sheet: SheetMetadata): string {
  const cols = [170, 320, 470, 620];
  const rows = [165, 295, 425];
  let ops = sheetBorderOps(sheet);
  if (sheet.category === 'architectural') ops += architecturalPlanOps(sheet, cols, rows);
  else if (sheet.category === 'structural') ops += structuralPlanOps(sheet, cols, rows);
  else ops += detailOps(sheet);
  return ops;
}

export function buildVectorDrawingPdf(sheet: SheetMetadata): ArrayBuffer {
  const stream = buildContentStream(sheet);
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${enc.encode(stream).byteLength} >>\nstream\n${stream}endstream\nendobj\n`,
  ];

  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(enc.encode(body).byteLength);
    body += obj;
  }
  const xrefPos = enc.encode(body).byteLength;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  const full = enc.encode(body + xref);
  const copy = new Uint8Array(full.byteLength);
  copy.set(full);
  return copy.buffer;
}

export function createSampleDrawingBytes(): Map<string, ArrayBuffer> {
  const map = new Map<string, ArrayBuffer>();
  for (const sheet of SAMPLE_SHEETS) {
    map.set(sheet.id, buildVectorDrawingPdf(sheet));
  }
  return map;
}

/** Finished stages with their dates. The 3D sample never shows work ahead of these. */
const SAMPLE_DONE: Readonly<Record<string, readonly [start: string, finish: string]>> = {
  design: ['2026-11-15', '2026-11-20'],
  approvals: ['2026-11-15', '2026-11-20'],
  'site-setup': ['2026-11-15', '2026-11-20'],
  layout: ['2026-11-15', '2026-11-20'],
  excavation: ['2026-11-15', '2026-11-20'],
  pcc: ['2026-11-15', '2026-11-20'],
  footing: ['2026-11-15', '2026-11-20'],
  plinth: ['2026-11-21', '2026-11-24'],
  backfill: ['2026-11-25', '2026-11-27'],
  'columns@0': ['2026-11-27', '2026-11-29'],
  'slab-steel@0': ['2026-11-30', '2026-12-02'],
  'slab-concrete@0': ['2026-12-03', '2026-12-03'],
  'prop-removal@0': ['2026-12-18', '2026-12-18'],
  'brickwork@0': ['2026-12-19', '2026-12-22'],
};
const SAMPLE_RUNNING: Readonly<Record<string, readonly [start: string, percent: number]>> = {
  'columns@1': ['2026-12-20', 65],
  'services@0': ['2026-12-23', 30],
};

export function createSampleStages(): SiteStage[] {
  return createSiteStages(4).map((stage) => {
    const done = SAMPLE_DONE[stage.id];
    if (done) {
      return {
        ...stage,
        status: 'done',
        progressPercent: 100,
        actualStart: done[0],
        actualFinish: done[1],
      };
    }
    const running = SAMPLE_RUNNING[stage.id];
    if (!running) return stage;
    return {
      ...stage,
      status: 'in-progress',
      progressPercent: running[1],
      actualStart: running[0],
    };
  });
}

export function createSampleMemberLinks(): MemberSiteLink[] {
  return [
    {
      memberId: 'f1-footing-set',
      marks: SAMPLE_PLAN_MARKS['f1-footing-set'] ?? [],
      stageId: 'footing',
      done: [{ id: 'sample-done-f1-1', date: '2026-11-18', count: 12 }],
    },
    {
      memberId: 'c3-column-cage',
      marks: SAMPLE_PLAN_MARKS['c3-column-cage'] ?? [],
      stageId: 'columns@1',
      done: [{ id: 'sample-done-c3-1', date: '2026-12-21', count: 14 }],
    },
    {
      memberId: 'b7-beam-design',
      marks: SAMPLE_PLAN_MARKS['b7-beam-design'] ?? [],
      stageId: 'slab-steel@1',
      done: [{ id: 'sample-done-b7-1', date: '2026-12-22', count: 12 }],
    },
    {
      memberId: 's2-slab-zone',
      marks: SAMPLE_PLAN_MARKS['s2-slab-zone'] ?? [],
      stageId: 'slab-steel@1',
      done: [],
    },
  ];
}
