import type { ConstructionProject } from '@mangotools/runtime';
import { displayedShape, memberNotes, rowNotes } from './barReview.ts';
import { barText } from './barStrings.ts';
import { cutReview } from './cutReview.ts';
import { cutText } from './cutStrings.ts';
import { PROVENANCE_COLUMNS, revisionProvenanceValues } from './printReport.ts';
import { localFileDate, projectFileSlug } from './projectFileName.ts';
import { formatBbsValue, formatQuantity } from './quantityFormat.ts';
import { reportStrings as t } from './reportStrings.ts';
import { sourceNotes } from './sheetSources.ts';
export type SavedOutput = NonNullable<
  ConstructionProject['revisions'][number]['calculationOutput']
>;
export type BbsItem = SavedOutput['bbsItems'][number];
export const BBS_COLUMNS = [
  ['barMark', t.mark, 'mark'],
  ['memberId', t.memberId, 'memberId'],
  ['memberLabel', t.member, 'member'],
  ['memberType', t.type, 'type'],
  ['description', t.description, 'description'],
  ['diameterMm', t.diameter, 'diameter'],
  ['calculatedCuttingLengthMm', t.calculated, 'calculated'],
  ['singleBarCuttingLengthMm', t.cut, 'cut'],
  ['singleBarCuttingLengthM', t.cutM, 'cutM'],
  ['barsPerMember', t.perMember, 'perMember'],
  ['totalBarCount', t.count, 'count'],
  ['totalLengthM', t.length, 'length'],
  ['unitWeightKgPerM', t.unitWeight, 'unitWeight'],
  ['totalWeightKg', t.weight, 'weight'],
  ['totalWeightTonnes', t.tonnes, 'tonnes'],
  ['cuttingMethodLabel', t.method, 'method'],
] as const satisfies readonly (readonly [keyof BbsItem, string, string])[];
export function csvCell(value: string): string {
  const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}
export function bbsCsv(project: ConstructionProject, revisionNumber: number): string {
  const revision = project.revisions.find((r) => r.revisionNumber === revisionNumber);
  if (!revision?.calculationOutput) throw new Error(t.noOutput);
  const versions = revisionProvenanceValues(revision);
  const headers = [
    t.projectId,
    t.projectName,
    t.revision,
    ...BBS_COLUMNS.map(([, label]) => label),
    t.readyToCut,
    cutText('drawing'),
    cutText('stockMm'),
    barText('details'),
    t.shape,
    t.dimensions,
    ...PROVENANCE_COLUMNS,
  ];
  const rows = revision.calculationOutput.bbsItems.map((item) => {
    const review = cutReview(item, project, revision);
    return [
      project.id,
      project.name,
      String(revisionNumber),
      ...BBS_COLUMNS.map(([key]) => formatBbsValue(key, item[key])),
      review.label,
      sourceNotes(project, revision, item.memberId, 'en'),
      String(project.stockLengthMm ?? ''),
      [review.detail, memberNotes(project, revision, item.memberId), rowNotes(item)]
        .filter(Boolean)
        .join(' · '),
      displayedShape(item.shapeDetails),
      Object.entries(item.shapeDetails.dimensionsMm)
        .map(([key, value]) => `${key}: ${formatQuantity(value, 0)}`)
        .join('; '),
      ...versions,
    ];
  });
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}
export function bbsFileName(name: string, revisionNumber: number, date = new Date()): string {
  return `${projectFileSlug(name)}-bbs-r${revisionNumber}-${localFileDate(date)}.csv`;
}

export function downloadBbs(project: ConstructionProject, revisionNumber: number) {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', bbsCsv(project, revisionNumber)], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = bbsFileName(project.name, revisionNumber);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
