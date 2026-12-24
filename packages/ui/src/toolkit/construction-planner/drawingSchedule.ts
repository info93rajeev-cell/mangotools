import { type ConstructionProject, getWorkerHost } from '@mangotools/runtime';
import { z } from 'zod';
import type { Fields, TextPage } from './drawingPlacement.ts';
import { prepareMemberRevision } from './memberCalculation.ts';
import { type MemberInput, memberFromDraft } from './memberDraft.ts';
import { currentRevision } from './projectModel.ts';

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
export type Row = z.infer<typeof rowSchema>;
export async function scheduleRows(page: TextPage) {
  const result = await getWorkerHost().run('civil.drawing.schedule@1', page, {});
  if (!result.ok) throw Error(result.error.code);
  return z.object({ rows: z.array(rowSchema) }).parse(result.value).rows;
}
const normalize = (s: string) => s.trim().toUpperCase().replace(/[ -]/g, '');
export function reviewRow(row: Row, members: MemberInput[]) {
  const existing = members.filter((m) => normalize(m.label) === normalize(row.mark ?? ''));
  const incompatible = existing.length > 1 || existing.some((m) => m.memberType !== row.kind);
  const blocked = incompatible || row.conflict || !row.mark || row.cells.some((c) => c.missing);
  const different = existing.some((m) =>
    Object.entries(m).some(
      ([k, v]) =>
        ['heightMm', 'widthMm', 'depthMm', 'lengthMm', 'thicknessMm'].includes(k) &&
        String(v.value) !== row.values[k],
    ),
  );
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

export async function scheduleRevision(project: ConstructionProject, rows: Row[], fields: Fields) {
  const revision = currentRevision(project);
  const members = [...(revision?.members ?? [])];
  const seen = new Set<string>();
  if (!rows.length || fields.confirm !== 'yes') throw Error();
  for (const row of rows) {
    const { blocked, existing } = reviewRow(row, members);
    const mark = normalize(row.mark ?? '');
    if (blocked || seen.has(mark)) throw Error();
    seen.add(mark);
    if (existing && fields[`replace${row.mark}`] !== existing.id) throw Error();
    const m = readMember(row, existing?.id ?? crypto.randomUUID(), fields);
    if (existing) members[members.indexOf(existing)] = m;
    else members.push(m);
  }
  return prepareMemberRevision(project, members, revision?.memberQueries);
}
