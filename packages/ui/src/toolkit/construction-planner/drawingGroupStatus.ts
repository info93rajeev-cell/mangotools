import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { SheetMetadata } from './types.ts';

export function drawingGroupStatus(sheets: SheetMetadata[], lang: SiteLanguage = 'en'): string {
  const unit = engineerText(sheets.length === 1 ? es.sheetSingular : es.sheetPlural, lang);
  const count = `${sheets.length} ${unit}`;
  if (!sheets.length) return `${count} · ${engineerText(es.pendingSheets, lang)}`;
  const allUploaded = sheets.every((sheet) => sheet.status === 'Uploaded');
  const suffix = engineerText(allUploaded ? es.uploadedSuffix : es.referenceOnly, lang);
  return `${count} · ${suffix}`;
}
