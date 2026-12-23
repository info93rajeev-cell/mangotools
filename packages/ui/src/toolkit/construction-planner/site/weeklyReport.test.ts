import { type ConstructionProject, createEmptySite } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { wrapWords } from './pictureShare.ts';
import type { SiteScheduleOutput } from './siteEngineSchemas.ts';
import { createSiteStages } from './stageBuilder.ts';
import {
  buildWeeklyReportData,
  buildWeeklyReportText,
  weeklyReportRows,
  weekStartMonday,
} from './weeklyReport.ts';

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

  it('names at most three late stages and one line for the house', () => {
    const project = baseProject();
    const stages = createSiteStages(1);
    const site = {
      ...createEmptySite('owner'),
      stages,
      plan: { builtUpAreaSqFtPerFloor: '1000', storeys: 1, startDate: '2026-10-01' },
    };
    const item = (id: string, baselineFinish: number) => ({
      id,
      templateId: id,
      baselineStart: 0,
      baselineFinish,
      forecastStart: 60,
      forecastFinish: baselineFinish + 69,
    });
    const schedule = {
      delayDays: 69,
      items: [...stages.map((s, i) => item(s.id, i < 5 ? 10 + i : 400))],
    } as unknown as SiteScheduleOutput;
    const report = buildWeeklyReportData({
      project: { ...project, site },
      weekStart: '2026-12-21',
      includeMoney: false,
      schedule,
      ledger: null,
      weekLedger: null,
      lang: 'en',
      today: '2026-12-23',
    });
    expect(report.lateItems).toHaveLength(3);
    const text = buildWeeklyReportText(report, 'en');
    expect(text).toContain('The house is 69 days behind plan.');
  });

  it('lists finished work line by line under its floor, and a low cube result first', () => {
    const project = baseProject();
    const stages = createSiteStages(1).map((stage) =>
      ['footing', 'columns@0', 'slab-concrete@0'].includes(stage.id)
        ? { ...stage, status: 'done' as const, actualFinish: '2026-12-22' }
        : stage,
    );
    const slab = stages.find((stage) => stage.id === 'slab-concrete@0');
    if (slab) slab.cubeResults = { day28: '8' };
    const report = buildWeeklyReportData({
      project: { ...project, site: { ...createEmptySite('owner'), stages } },
      weekStart: '2026-12-21',
      includeMoney: false,
      schedule: null,
      ledger: null,
      weekLedger: null,
      lang: 'en',
    });
    expect(report.workDone.slice(1)).toEqual([
      'Ground floor (G):',
      '• Columns',
      '• Slab concreting',
    ]);
    expect(weeklyReportRows(report, 'en')[0]?.[0]).toBe('Low cube strength');
  });
});
