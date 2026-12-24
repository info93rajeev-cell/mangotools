import { type ConstructionProject, getWorkerHost } from '@mangotools/runtime';
import { z } from 'zod';
import type { Fields, TextPage } from './drawingPlacement.ts';
import { prepareMemberRevision } from './memberCalculation.ts';
import { draftFromMember, type MemberInput, memberFromDraft } from './memberDraft.ts';
import { currentRevision } from './projectModel.ts';
import { fillSheet, type Source, sheetInfo } from './sheetSources.ts';

const rowSchema = z.object({
  kind: z.enum(['footing', 'beam', 'column', 'slab']),
  mark: z.string().nullable(),
  scope: z.string(),
  conflict: z.boolean(),
  values: z.record(z.string(), z.string()),
  cells: z.array(
    z.object({ column: z.string(), text: z.string().nullable(), missing: z.string().nullable() }),
  ),
});
export type Row = z.infer<typeof rowSchema> & {
  mainShort?: boolean;
  sheetNumber?: string;
  revision?: string;
};
export async function scheduleRows(page: TextPage) {
  const result = await getWorkerHost().run('civil.drawing.schedule@1', page, {});
  if (!result.ok) throw Error(result.error.code);
  const info = sheetInfo(page.items);
  const mainShort = page.items.some((i) => /^main\s*\(\s*short\s*\)$/i.test(i.text.trim()));
  return z
    .object({ rows: z.array(rowSchema) })
    .parse(result.value)
    .rows.map((row): Row => ({ ...row, ...info, mainShort: row.kind === 'slab' && mainShort }));
}
const normalize = (s: string) => s.trim().toUpperCase().replace(/[ -]/g, '');
export function reviewRow(row: Row, members: MemberInput[]) {
  const existing = members.filter((m) => normalize(m.label) === normalize(row.mark ?? ''));
  const incompatible = existing.length > 1 || existing.some((m) => m.memberType !== row.kind);
  const blocked = incompatible || row.conflict || !row.mark || row.cells.some((c) => c.missing);
  const different = existing.some((m) => {
    const values = draftFromMember(m).values;
    return Object.entries(row.values).some(
      ([k, v]) => k !== 'count' && Number(values[k]) !== Number(v),
    );
  });
  return { existing: existing[0], blocked, different, incompatible };
}
function readMember(row: Row, id: string, f: Fields) {
  const mark = row.mark ?? '';
  const copies = row.kind === 'footing' ? 1 : Number(f[`${row.kind}Floors`]);
  if (!Number.isSafeInteger(copies) || copies < 1 || copies > 100) throw Error();
  const values = {
    ...row.values,
    count: String(Number(row.values.count) * copies),
    clearCoverMm: f[row.kind],
    concreteGrade: f.concreteGrade,
    steelGrade: f.steelGrade,
    tieHookAngle: f.angle,
    stirrupHookAngle: f.angle,
    hangerEnds: f.ends,
    mainBarsRunAlong: f[`axis${mark}`],
  };
  const m = memberFromDraft(
    {
      id,
      type: row.kind,
      label: mark,
      confirmed: true,
      method: 'is2502-method-a',
      factor: f.k,
      values,
    },
    id,
  );
  for (const [key, field] of Object.entries(m)) {
    if (
      typeof field === 'object' &&
      field &&
      'value' in field &&
      String(field.value) === row.values[key]
    )
      field.origin = 'pdf-text-suggestion';
  }
  return m;
}

export interface Sheet {
  drawingId: string;
  page: number;
}
export function longChoice(row: Row, fields: Fields) {
  const axis = fields[`axis${row.mark}`];
  return (
    row.mainShort &&
    axis &&
    Number(row.values[`${axis}Mm`]) >
      Math.min(Number(row.values.lengthMm), Number(row.values.widthMm))
  );
}
function differs(row: Row, m: MemberInput, fields: Fields) {
  const v = draftFromMember(m).values;
  const options: Fields = {
    clearCoverMm: fields[row.kind],
    steelGrade: fields.steelGrade,
    concreteGrade: fields.concreteGrade,
    is2502KFactor: fields.k,
  };
  if (row.kind === 'beam')
    Object.assign(options, { stirrupHookAngle: fields.angle, hangerEnds: fields.ends });
  if (row.kind === 'slab') options.mainBarsRunAlong = fields[`axis${row.mark}`];
  return (
    m.cuttingMethod.value !== 'is2502-method-a' ||
    !!m.laps ||
    !!m.dowels ||
    Object.entries(options).some(([k, val]) => val && val !== v[k])
  );
}
export function floorChoice(
  row: Row,
  existing: MemberInput,
  f: Fields,
  sources: Source[],
  sheet?: Sheet,
) {
  const duplicate = sources.some(
    (s) =>
      s.drawingId === sheet?.drawingId &&
      s.page === sheet.page &&
      normalize(s.mark) === normalize(row.mark ?? ''),
  );
  const different = reviewRow(row, [existing]).different || differs(row, existing, f);
  const add = !duplicate && !different && row.scope === 'this-floor';
  const choice = f[`action${row.mark}`];
  const action =
    choice === 'replace' || f[`replace${row.mark}`] === existing.id
      ? 'replace'
      : choice === 'separate' || !add
        ? 'separate'
        : 'add';
  return { duplicate, different, add, action };
}
function checkRow(
  row: Row,
  members: MemberInput[],
  fields: Fields,
  sources: Source[],
  sheet?: Sheet,
) {
  const { blocked, existing } = reviewRow(row, members);
  if (blocked || (longChoice(row, fields) && fields[`override${row.mark}`] !== 'yes'))
    throw Error();
  const choice = existing && floorChoice(row, existing, fields, sources, sheet);
  if (
    existing &&
    choice &&
    fields[`action${row.mark}`] !== choice.action &&
    fields[`replace${row.mark}`] !== existing.id
  )
    throw Error();
  return { existing, choice };
}
function separateLabel(
  m: MemberInput,
  members: MemberInput[],
  sheetNumber: string,
  duplicate: boolean,
) {
  m.label = `${m.label} (${sheetNumber})`;
  if (duplicate || members.some((old) => normalize(old.label) === normalize(m.label)))
    throw Error();
}
function mergeRow(
  row: Row,
  members: MemberInput[],
  fields: Fields,
  sources: Source[],
  sheet?: Sheet,
) {
  const { existing, choice } = checkRow(row, members, fields, sources, sheet);
  const separate = choice?.action === 'separate';
  const m = readMember(row, separate || !existing ? crypto.randomUUID() : existing.id, fields);
  const count = m.count.value;
  const sheetNumber = fields.sheetNumber || row.sheetNumber || sheet?.drawingId || '';
  if (separate) separateLabel(m, members, sheetNumber, choice.duplicate);
  if (existing && choice?.action === 'add') {
    m.count = { ...m.count, origin: 'typed', value: count + existing.count.value };
  }
  if (existing && !separate) members[members.indexOf(existing)] = m;
  else members.push(m);
  const next = choice?.action === 'replace' ? sources.filter((s) => s.memberId !== m.id) : sources;
  if (sheet)
    next.push({
      ...sheet,
      sheetNumber,
      revision: fields.revision ?? row.revision,
      count,
      mark: row.mark ?? '',
      memberId: m.id,
    });
  return next;
}
export async function scheduleRevision(
  project: ConstructionProject,
  rows: Row[],
  fields: Fields,
  sheet?: Sheet,
) {
  const revision = currentRevision(project);
  const members = [...(revision?.members ?? [])];
  let sources = [...(revision?.scheduleSources ?? [])];
  const seen = new Set<string>();
  if (!rows.length || fields.confirm !== 'yes') throw Error();
  for (const row of rows) {
    const mark = normalize(row.mark ?? '');
    if (seen.has(mark)) throw Error();
    seen.add(mark);
    sources = mergeRow(row, members, fields, sources, sheet);
  }
  const apply = await prepareMemberRevision(project, members, revision?.memberQueries);
  return (p: ConstructionProject) => {
    const next = apply(p);
    const saved = currentRevision(next);
    if (saved && sources.length) saved.scheduleSources = sources;
    if (sheet)
      next.drawings = fillSheet(
        next,
        sheet.drawingId,
        fields.revision ?? rows[0].revision,
        fields.sheetNumber || rows[0].sheetNumber,
      );
    return next;
  };
}
