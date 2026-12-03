import { describe, expect, it } from 'vitest';
import { backupFileName, formatBackupSize } from './backupPresentation.ts';

describe('Recognizable construction backups', () => {
  const day = new Date(2026, 11, 3);
  it('distinguishes drawing content and includes a local calendar date', () => {
    expect(backupFileName('Site A', false, day)).toBe('site-a-backup-2026-12-03.json');
    expect(backupFileName('Site A', true, day)).toBe('site-a-backup-with-drawings-2026-12-03.json');
    expect(backupFileName('मेरा घर', false, day)).toContain('मेरा-घर-backup-');
    expect(backupFileName(' / ', false, day)).toBe('construction-project-backup-2026-12-03.json');
  });
  it('shows real serialized byte size with explicit units', () => {
    expect(formatBackupSize(1024)).toBe('1.00 KB');
    expect(formatBackupSize(1048576)).toBe('1.00 MB');
  });
});
