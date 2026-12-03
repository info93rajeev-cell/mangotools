import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import type { SheetMetadata } from './types.ts';

export function drawingGroupStatus(sheets: SheetMetadata[]): string {
  const count = `${sheets.length} ${sheets.length === 1 ? t.sheetSingular : t.sheetPlural}`;
  if (!sheets.length) return `${count} · ${t.pendingSheets}`;
  return `${count} · ${sheets.every((sheet) => sheet.status === 'Uploaded') ? t.uploadedSuffix : t.referenceOnly}`;
}
