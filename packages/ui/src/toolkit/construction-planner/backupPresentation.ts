import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { localFileDate, projectFileSlug } from './projectFileName.ts';

export function backupFileName(name: string, include: boolean, date = new Date()): string {
  return `${projectFileSlug(name)}-backup${include ? '-with-drawings' : ''}-${localFileDate(date)}.json`;
}
export function formatBackupSize(bytes: number): string {
  return bytes < 1048576
    ? `${(bytes / 1024).toFixed(2)} ${t.kb}`
    : `${(bytes / 1048576).toFixed(2)} ${t.mb}`;
}
