import { createEmptySite, type SiteManagement, siteManagementSchema } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { markNoWork, missedDays } from './missedDays.ts';

const worker = { id: 'w', name: 'रामू', trade: 'Mason', dailyWage: '900', active: true };
const mark = { w: { status: 'present' as const, dailyWage: '900' } };
const site = (days: string[]): SiteManagement => ({
  ...createEmptySite('owner'),
  workers: [worker],
  attendance: Object.fromEntries(days.map((day) => [day, mark])),
});

describe('days without attendance', () => {
  it('names the empty days since the first marked one, at most a week', () => {
    expect(missedDays(site(['2026-12-20', '2026-12-22']), '2026-12-24')).toEqual([
      '2026-12-21',
      '2026-12-23',
    ]);
    expect(missedDays(site(['2026-11-01']), '2026-12-24')).toHaveLength(7);
    expect(missedDays(site([]), '2026-12-24')).toEqual([]);
    expect(missedDays({ ...site(['2026-12-20']), workers: [] }, '2026-12-24')).toEqual([]);
  });

  it('does not ask again about a day without work, and saves it', () => {
    const rest = markNoWork(site(['2026-12-20', '2026-12-22']), '2026-12-21');
    expect(missedDays(rest, '2026-12-24')).toEqual(['2026-12-23']);
    expect(siteManagementSchema.parse(rest).noWorkDays).toEqual(['2026-12-21']);
  });
});
