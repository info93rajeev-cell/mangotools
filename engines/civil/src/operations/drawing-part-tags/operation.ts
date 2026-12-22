import { defineOperation, ok, warning } from '@mangotools/core';
import { z } from 'zod';
import { scheduleRows } from './schedule.ts';
import { type Item, type Page, pageInput, type Tags, tagOutput } from './schema.ts';

const kinds = {
  F: 'footing',
  C: 'column',
  B: 'beam',
  PB: 'beam',
  GB: 'beam',
  S: 'slab',
  D: 'door',
  W: 'window',
  V: 'ventilator',
  ST: 'stair',
} as const;
function kindOf(text: string) {
  const prefix = /^(PB|GB|ST|[FCBSDWV])(?:-|\s+)?\d+[A-Z]?$/i.exec(text.trim())?.[1];
  return prefix ? kinds[prefix.toUpperCase() as keyof typeof kinds] : undefined;
}

function exclusion(
  i: Item,
  grid: Set<string>,
  rows: Set<Item>,
): Tags['ignored'][number]['reason'] | undefined {
  const label = i.text.trim().toUpperCase();
  if (grid.has(label)) return 'grid label';
  if (!i.width || !i.height) return 'empty box';
  if (rows.has(i)) return 'schedule row';
  if (i.x >= 0.6 && i.y >= 0.85 && /^S-\d{2,}[A-Z]?$/.test(label)) return 'sheet number';
  return undefined;
}

function findTags({ items, gridLabels }: Page) {
  const grid = new Set(gridLabels?.map((s) => s.toUpperCase()));
  const marks = new Set(
    items.filter(
      (i) => kindOf(i.text) && i.width && i.height && !grid.has(i.text.trim().toUpperCase()),
    ),
  );
  const rows = scheduleRows(items, marks);
  const proposals: Tags['proposals'] = [];
  const ignored: Tags['ignored'] = [];
  for (const [index, item] of items.entries()) {
    const kind = kindOf(item.text);
    const reason = exclusion(item, grid, rows);
    if (reason || !kind) {
      ignored.push({ index, reason: reason ?? 'not a mark' });
      continue;
    }
    const { text, ...box } = item;
    const review = kind === 'ventilator' || kind === 'stair';
    proposals.push({
      mark: text.trim(),
      kind,
      box,
      confidence: review ? 'low' : 'high',
      reason: review ? 'check kind' : 'plan mark',
    });
  }
  const codes = [
    'CIVIL_ESTIMATION_AID_ONLY',
    'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
    'CIVIL_LOCAL_PRACTICE_VARIES',
    'CIVIL_NOT_PROFESSIONAL_REPLACEMENT',
  ];
  if (!items.some((i) => i.text.trim())) codes.unshift('CIVIL_NO_TEXT');
  const working = [
    {
      ref: 'proposals',
      formulaKey: 'drawing.partTags',
      variables: { items: String(items.length), ignored: String(ignored.length) },
      result: String(proposals.length),
    },
  ];
  return ok(
    { proposals, ignored, working },
    codes.map((c) => warning(c)),
  );
}

export const drawingPartTags = defineOperation({
  id: 'civil.drawing.part-tags',
  major: 1,
  title: 'Find part marks',
  summary: 'Suggest printed plan marks for a person to check. No sizes or quantities are inferred.',
  input: pageInput,
  params: z.strictObject({}),
  output: tagOutput,
  errors: [],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: findTags,
});
