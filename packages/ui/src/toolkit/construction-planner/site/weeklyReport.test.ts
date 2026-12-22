import type { ConstructionProject } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { buildWeeklyReportData, buildWeeklyReportText, weekStartMonday } from './weeklyReport.ts';
import { wrapWords } from './weeklyReportShare.ts';

function baseProject(): ConstructionProject {
  return {
    id: 'p1',
    name: 'My House',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
    version: 1,
    currentRevisionNumber: 1,
    overview: {
      projectName: 'My House',
      location: '',
      projectType: 'residential',
      floors: 'G+1',
      sitePortion: 'Main',
      unitSystem: 'metric',
      concreteStandard: 'IS 456:2000',
      rebarStandard: 'IS 1786:2008',
    },
    drawings: [],
    revisions: [],
    site: {
      role: 'owner',
      stages: [],
      workers: [],
      attendance: {},
      workerPayments: [],
      materials: [],
      expenses: [],
    },
  };
}

describe('weeklyReport', () => {
  it('snaps any date to Monday', () => {
    expect(weekStartMonday('2026-12-23')).toBe('2026-12-21');
  });

  it('shows Not recorded instead of zero when nothing was entered and hides money when off', () => {
    const project = baseProject();
    const reportOff = buildWeeklyReportData({
      project,
      weekStart: '2026-12-21',
      includeMoney: false,
      schedule: null,
      ledger: null,
      weekLedger: null,
      lang: 'hi',
    });
    expect(reportOff.workerDaysText).toBe('दर्ज नहीं');
    expect(reportOff.moneyPaidText).toBeNull();
    const textOff = buildWeeklyReportText(reportOff, 'hi');
    expect(textOff).not.toContain('₹');
    expect(textOff).toContain('दर्ज नहीं');

    const reportOn = buildWeeklyReportData({
      project,
      weekStart: '2026-12-21',
      includeMoney: true,
      schedule: null,
      ledger: null,
      weekLedger: null,
      lang: 'en',
    });
    expect(reportOn.moneyPaidText).toBe('Not recorded');
    expect(reportOn.moneyDueText).toBe('Not recorded');
  });

  it('says not recorded, not "nothing late", when there is no schedule', () => {
    const report = buildWeeklyReportData({
      project: baseProject(),
      weekStart: '2026-12-21',
      includeMoney: false,
      schedule: null,
      ledger: null,
      weekLedger: null,
      lang: 'en',
    });
    expect(report.lateItems).toBeNull();
    expect(buildWeeklyReportText(report, 'en')).toContain('Late work: Not recorded');
  });

  it('keeps every word of a long line', () => {
    const text = 'one two three four five six seven';
    const lines = wrapWords(text, 10, (part) => part.length);
    expect(lines.join(' ')).toBe(text);
    expect(lines.every((line) => line.length <= 10)).toBe(true);
  });
});
