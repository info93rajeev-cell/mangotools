import type { ConstructionProject } from '@mangotools/runtime';

const BACKUP_KEY_PREFIX = 'construction-site-backup:';
const SEVEN_DAYS_MS = 7 * 86_400_000;

export function recordBackupDownload(projectId: string, nowMs = Date.now()): void {
  try {
    localStorage.setItem(`${BACKUP_KEY_PREFIX}${projectId}`, String(nowMs));
  } catch {
    /* Optional browser reminder state. */
  }
}

export function readLastBackupAt(projectId: string): number | null {
  try {
    const raw = localStorage.getItem(`${BACKUP_KEY_PREFIX}${projectId}`);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function needsBackupReminder(
  project: Pick<ConstructionProject, 'id' | 'createdAt'>,
  nowMs = Date.now(),
  recordedBackupMs: number | null = readLastBackupAt(project.id),
): { remind: boolean; daysSince: number } {
  const anchor = recordedBackupMs ?? Date.parse(project.createdAt);
  if (!Number.isFinite(anchor)) return { remind: false, daysSince: 0 };
  const elapsed = Math.max(0, nowMs - anchor);
  return {
    remind: elapsed >= SEVEN_DAYS_MS,
    daysSince: Math.floor(elapsed / 86_400_000),
  };
}
