import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';

export function backupFileName(name: string, include: boolean, date = new Date()): string {
  const project =
    name
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || t.backupProjectName;
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
  return `${project}-backup${include ? '-with-drawings' : ''}-${day}.json`;
}
export function formatBackupSize(bytes: number): string {
  return bytes < 1048576
    ? `${(bytes / 1024).toFixed(2)} ${t.kb}`
    : `${(bytes / 1048576).toFixed(2)} ${t.mb}`;
}
