import type { AttendanceMark, ConstructionProject } from '@mangotools/runtime';
import { csvCell } from '../bbsReport.ts';
import { localFileDate, projectFileSlug } from '../projectFileName.ts';
import { billState } from './billPayments.ts';
import { rupees } from './contract.ts';
import { stageTemplateById } from './stageStrings.ts';

function stageNameForCsv(project: ConstructionProject, stageId: string | undefined): string {
  if (!stageId) return '';
  const st = project.site?.stages.find((s) => s.id === stageId);
  if (!st) return stageId;
  return st.customName ?? stageTemplateById(st.templateId)?.en ?? st.templateId;
}

/** An absent day has no overtime, whatever an old record says. */
function overtimeCells(mark: AttendanceMark): string[] {
  if (mark.status === 'absent') return ['', ''];
  return [mark.overtimeHours ?? '', mark.overtimeRatePerHour ?? ''];
}

export function attendanceCsv(project: ConstructionProject): string {
  const site = project.site;
  const workerMap = new Map((site?.workers ?? []).map((w) => [w.id, w]));
  const headers = [
    'Project ID',
    'Project name',
    'Date',
    'Worker ID',
    'Worker',
    'Trade',
    'Status',
    'Daily wage',
    'Overtime hours',
    'Overtime rate',
  ];
  const rows: string[][] = [];
  const dates = Object.keys(site?.attendance ?? {}).sort();
  for (const date of dates) {
    const marks = site?.attendance[date] ?? {};
    for (const [workerId, mark] of Object.entries(marks)) {
      const worker = workerMap.get(workerId);
      rows.push([
        project.id,
        project.name,
        date,
        workerId,
        worker?.name ?? workerId,
        worker?.trade ?? '',
        mark.status,
        mark.dailyWage,
        ...overtimeCells(mark),
      ]);
    }
  }
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

/** With every later part payment, the same figures as on the screen. */
function paidAndLeft(bill: Parameters<typeof billState>[0]): string[] {
  if (!bill.amount) return ['', ''];
  const { paid, remaining } = billState(bill);
  return [rupees(paid), rupees(remaining)];
}

export function materialsCsv(project: ConstructionProject): string {
  const site = project.site;
  const headers = [
    'Project ID',
    'Project name',
    'Date',
    'Kind',
    'Material',
    'Quantity',
    'Unit',
    'Bill amount',
    'Paid amount',
    'Left to pay',
    'Supplier',
    'Stage',
    'Note',
  ];
  const rows = (site?.materials ?? []).map((m) => [
    project.id,
    project.name,
    m.date,
    m.kind,
    m.material,
    m.quantity,
    m.unit,
    m.amount ?? '',
    ...paidAndLeft(m),
    m.supplier ?? '',
    stageNameForCsv(project, m.stageId),
    m.note ?? '',
  ]);
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function expensesCsv(project: ConstructionProject): string {
  const site = project.site;
  const headers = [
    'Project ID',
    'Project name',
    'Date',
    'Category',
    'Description',
    'Amount',
    'Paid amount',
    'Left to pay',
    'Stage',
  ];
  const rows = (site?.expenses ?? []).map((e) => [
    project.id,
    project.name,
    e.date,
    e.category,
    e.description,
    e.amount,
    ...paidAndLeft(e),
    stageNameForCsv(project, e.stageId),
  ]);
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function siteCsvFileName(
  projectName: string,
  kind: 'attendance' | 'materials' | 'expenses' | 'payments',
  date = new Date(),
): string {
  return `${projectFileSlug(projectName)}-${kind}-${localFileDate(date)}.csv`;
}

export function downloadSiteCsv(fileName: string, csvText: string): void {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', csvText], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
