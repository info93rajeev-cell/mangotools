import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as runtime from '@mangotools/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { engineLoaders } from '../../../../../../generated/engine-loaders.ts';
import { PlannerSession } from '../plannerSession.ts';
import { createEmptyProject } from '../projectModel.ts';
import { areaEquivalents, toSqFtString } from './areaConverter.ts';
import { needsBackupReminder } from './backupReminder.ts';
import {
  attachOwnerSitePlan,
  installOwnerSiteProject,
  syncStagesForStoreys,
} from './ownerProject.ts';
import { runSiteLedger, runSiteSchedule } from './siteEngineAdapter.ts';
import { addCalendarDays, calendarDaysBetween, formatInr, formatSiteDate } from './siteFormat.ts';
import { createSiteStages, storeyLabel } from './stageBuilder.ts';
import { activeSiteStage } from './stageOrder.ts';
import { STAGE_PHASES, STAGE_TEMPLATES } from './stageStrings.ts';

function realEstimateWorkerHost(): runtime.WorkerHost {
  const handle = runtime.createRequestHandler(engineLoaders, (signal) =>
    runtime.createBrowserContext({ signal }),
  );
  let nextId = 1;
  return {
    async run(operationId, input, params) {
      const response = await handle({ id: nextId++, type: 'run', operationId, input, params });
      if (!response?.ok) {
        return {
          ok: false,
          error: response?.error ?? {
            code: 'INTERNAL_ERROR',
            messageKey: 'errors.INTERNAL_ERROR',
          },
        };
      }
      return { ok: true, value: response.value, warnings: response.warnings };
    },
    dispose() {},
  };
}

interface YamlTemplate {
  phases: Array<{ id: string; hi: string; en: string; budgetSharePercent: number }>;
  stages: Array<{
    id: string;
    phase: string;
    each: 'once' | 'floor';
    days: number;
    hold?: boolean | 'trade-plan';
    tradePlan?: true;
    hi: string;
    en: string;
    checks: Array<{ id: string; hi: string; en: string }>;
  }>;
}

interface RawCheck {
  id: string;
  group?: string;
  added?: boolean;
  hi: string;
  en: string;
}

function extractRawChecksByStage(yamlText: string): Map<string, RawCheck[]> {
  const byStage = new Map<string, RawCheck[]>();
  let currentStageId = '';
  for (const line of yamlText.split(/\r?\n/)) {
    const stageMatch = /^\s*-\s+id:\s+(\S+)\s*$/.exec(line);
    if (stageMatch) {
      currentStageId = stageMatch[1];
      byStage.set(currentStageId, []);
      continue;
    }
    const checkMatch =
      /^\s*-\s+\{\s*id:\s*([^,]+)(?:, group: (\w+))?(, added: true)?,\s*hi:\s*(.+?),\s*en:\s*(.+?)\s*\}\s*$/.exec(
        line,
      );
    if (checkMatch && currentStageId) {
      byStage.get(currentStageId)?.push({
        id: checkMatch[1].trim(),
        ...(checkMatch[2] ? { group: checkMatch[2] } : {}),
        ...(checkMatch[3] ? { added: true } : {}),
        hi: checkMatch[4].trim(),
        en: checkMatch[5].trim(),
      });
    }
  }
  return byStage;
}

describe('CP-5 site logic', () => {
  it('matches docs/construction-planner/site-stage-template.yaml when present and keeps valid structure', () => {
    expect(STAGE_PHASES).toHaveLength(6);
    expect(STAGE_PHASES.reduce((sum, p) => sum + p.budgetSharePercent, 0)).toBe(100);
    expect(STAGE_TEMPLATES).toHaveLength(27);
    const yamlPath = join(process.cwd(), 'docs/construction-planner/site-stage-template.yaml');
    if (!existsSync(yamlPath)) return;
    const rawYaml = readFileSync(yamlPath, 'utf8');
    const parsed = parseYaml(rawYaml) as YamlTemplate;
    const rawChecks = extractRawChecksByStage(rawYaml);
    expect(STAGE_PHASES).toEqual(parsed.phases);
    const expectedStages = parsed.stages.map((s) => ({
      id: s.id,
      phase: s.phase,
      each: s.each,
      days: s.days,
      ...(s.hold ? { hold: true } : {}),
      ...(s.hold === 'trade-plan' ? { holdAdded: true } : {}),
      ...(s.tradePlan ? { tradePlan: true } : {}),
      hi: s.hi,
      en: s.en,
      checks: rawChecks.get(s.id) ?? [],
    }));
    expect(STAGE_TEMPLATES).toEqual(expectedStages);
  });

  it('builds the expected number of stages for 1, 2 and 3 storeys', () => {
    expect(createSiteStages(1)).toHaveLength(27);
    const twoStoreys = createSiteStages(2);
    expect(twoStoreys).toHaveLength(40);
    expect(twoStoreys.some((s) => s.id === 'columns@0' && s.floor === 0)).toBe(true);
    expect(twoStoreys.some((s) => s.id === 'columns@1' && s.floor === 1)).toBe(true);
    expect(createSiteStages(3)).toHaveLength(53);
    expect(createSiteStages(3, false)).toHaveLength(50);
    expect(() => createSiteStages(0)).toThrow();
    expect(() => createSiteStages(61)).toThrow();
    expect(storeyLabel(1, 'hi')).toContain('G');
    expect(storeyLabel(2, 'en')).toContain('G+1');
  });

  it('formats Indian currency, calendar dates and area conversions accurately', () => {
    expect(formatInr('1250000')).toBe('₹12,50,000');
    expect(formatInr('20400.50')).toBe('₹20,400.50');
    expect(formatInr('-450.00')).toBe('−₹450');
    expect(formatSiteDate('2027-01-04', 'hi')).toBe('4 जनवरी 2027');
    expect(formatSiteDate('2027-01-04', 'en')).toBe('4 January 2027');
    expect(addCalendarDays('2027-01-04', 21)).toBe('2027-01-25');
    expect(calendarDaysBetween('2027-01-04', '2027-01-25')).toBe(21);

    expect(toSqFtString('100', 'gaj')).toBe('900');
    expect(toSqFtString('100', 'sqm')).toBe('1076.39');
    expect(toSqFtString('0', 'sqft')).toBeNull();
    expect(areaEquivalents('900', 'sqft')).toEqual({
      sqft: '900',
      gaj: '100',
      sqm: '83.61',
    });
  });

  it('triggers backup reminders at 7 days unless a newer download was recorded', () => {
    const project = { id: 'p1', createdAt: '2026-12-01T00:00:00.000Z' };
    const day6 = Date.parse('2026-12-07T00:00:00.000Z');
    const day7 = Date.parse('2026-12-08T00:00:00.000Z');
    expect(needsBackupReminder(project, day6, null)).toEqual({ remind: false, daysSince: 6 });
    expect(needsBackupReminder(project, day7, null)).toEqual({ remind: true, daysSince: 7 });
    const exportedDay6 = Date.parse('2026-12-07T00:00:00.000Z');
    expect(needsBackupReminder(project, day7, exportedDay6)).toEqual({
      remind: false,
      daysSince: 1,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('installs a valid v3 owner project that round-trips and runs real estimate engines', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockImplementation(realEstimateWorkerHost);
    const store = runtime.createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    await installOwnerSiteProject(
      session,
      {
        projectName: 'राम नगर घर',
        plan: {
          builtUpAreaSqFtPerFloor: '1000',
          storeys: 2,
          startDate: '2027-01-04',
          totalBudget: '2500000',
        },
        drawings: [],
      },
      async () => {},
    );
    const saved = await store.getProject(session.project?.id ?? '');
    expect(saved?.site?.role).toBe('owner');
    expect(saved?.site?.stages).toHaveLength(40);
    expect(activeSiteStage(saved?.site?.stages ?? [])?.id).toBe('design');

    const baseSite = saved?.site as NonNullable<typeof saved>['site'] & object;
    const sched = await runSiteSchedule(baseSite, '2027-01-04', 'hi');
    expect(sched.ok).toBe(true);
    if (sched.ok) {
      expect(sched.output.baselineTotalDays).toBe(220);
      expect(sched.output.items.find((i) => i.id === 'prop-removal@1')?.baselineStart).toBe(141);
    }

    const withEntries: runtime.SiteManagement = {
      ...baseSite,
      workers: [{ id: 'w1', name: 'रामू', trade: 'Rajmistri', dailyWage: '900.00', active: true }],
      attendance: { '2027-01-04': { w1: { status: 'present', dailyWage: '900.00' } } },
      workerPayments: [
        { id: 'p1', date: '2027-01-04', workerId: 'w1', kind: 'wage', amount: '500.00' },
      ],
      materials: [
        {
          id: 'm1',
          date: '2027-01-04',
          kind: 'received',
          material: 'cement',
          quantity: '50',
          unit: 'bags',
          amount: '18500.00',
          paidAmount: '10000.00',
        },
      ],
      expenses: [
        {
          id: 'e1',
          date: '2027-01-04',
          category: 'transport',
          description: 'भाड़ा',
          amount: '1200.00',
        },
      ],
    };
    const ledger = await runSiteLedger(withEntries, undefined, 'en');
    expect(ledger.ok).toBe(true);
    if (ledger.ok) {
      expect(ledger.output.labour).toBe('900.00');
      expect(ledger.output.material).toBe('18500.00');
      expect(ledger.output.expense).toBe('1200.00');
      expect(ledger.output.totalCost).toBe('20600.00');
      expect(ledger.output.cashPaid).toBe('10500.00');
      expect(ledger.output.budgetRemaining).toBe('2479400.00');
    }

    const exported = runtime.exportProject(saved as NonNullable<typeof saved>);
    const imported = runtime.importProject(exported);
    expect(imported.status).toBe('success');
    if (imported.status === 'success') {
      expect(imported.project.site).toEqual(saved?.site);
    }
  });

  it('rejects actual dates before startDate and returns plain error when worker fails', async () => {
    const store = runtime.createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    const existing = createEmptyProject('eng-1', '2026-12-01T00:00:00.000Z');
    await session.install(existing);
    await attachOwnerSitePlan(session, {
      projectName: existing.name,
      plan: { builtUpAreaSqFtPerFloor: '1200', storeys: 1, startDate: '2027-01-04' },
      drawings: [],
    });
    const saved = await store.getProject('eng-1');
    const site = saved?.site as NonNullable<typeof saved>['site'] & object;
    expect(saved?.revisions).toEqual(existing.revisions);
    expect(site.stages).toHaveLength(27);

    const badDateSite: runtime.SiteManagement = {
      ...site,
      stages: site.stages.map((st, idx) => (idx === 0 ? { ...st, actualStart: '2027-01-01' } : st)),
    };
    const dateErr = await runSiteSchedule(badDateSite, '2027-01-04', 'en');
    expect(dateErr.ok).toBe(false);
    if (!dateErr.ok) expect(dateErr.errorMessage).toContain('start date');

    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue({
      run: async () => ({
        ok: false,
        error: { code: 'INTERNAL_ERROR', messageKey: 'errors.INTERNAL_ERROR' },
      }),
      dispose() {},
    });
    const schedFail = await runSiteSchedule(site, '2027-01-04', 'en');
    const ledgerFail = await runSiteLedger(site, undefined, 'en');
    expect(schedFail).toEqual({
      ok: false,
      errorMessage: 'Could not calculate the site schedule. Check stage dates and days.',
    });
    expect(ledgerFail).toEqual({
      ok: false,
      errorMessage: 'Could not calculate labour and cost totals. Check entered amounts and dates.',
    });
  });

  it('preserves finished stages when expanding storeys and blocks shrinking floors with records', () => {
    const gSite: runtime.SiteManagement = {
      ...runtime.createEmptySite('owner'),
      stages: createSiteStages(1).map((st) =>
        st.id === 'design' ? { ...st, status: 'done', progressPercent: 100 } : st,
      ),
    };
    const upgraded = syncStagesForStoreys(gSite, 2, 'en');
    expect(upgraded).toHaveLength(40);
    expect(upgraded.find((st) => st.id === 'design')?.status).toBe('done');
    expect(upgraded.some((st) => st.id === 'columns@1')).toBe(true);

    const withUpperRecord: runtime.SiteManagement = {
      ...gSite,
      stages: upgraded.map((st) =>
        st.id === 'columns@1' ? { ...st, note: 'Upper column started' } : st,
      ),
    };
    expect(() => syncStagesForStoreys(withUpperRecord, 1, 'en')).toThrow(/columns@1|Upper|Floor/i);
  });

  it('computes stage own days as forecastFinish - forecastStart (no off-by-one)', async () => {
    const { stageOwnDays } = await import('./SiteTodayHome.tsx');
    expect(stageOwnDays({ forecastStart: 10, forecastFinish: 17 })).toBe(7);
    expect(stageOwnDays({ forecastStart: 0, forecastFinish: 0 })).toBe(0);
  });

  it('accepts unsorted and legacy drawing categories in drawingReferenceSchema', () => {
    const base = {
      id: 'd1',
      fileName: 'plan.pdf',
      fileSizeBytes: 1024,
      mimeType: 'application/pdf',
      uploadedAt: '2026-12-22T00:00:00.000Z',
    };
    expect(
      runtime.drawingReferenceSchema.safeParse({ ...base, category: 'unsorted' }).success,
    ).toBe(true);
    expect(
      runtime.drawingReferenceSchema.safeParse({ ...base, category: 'structural' }).success,
    ).toBe(true);
    expect(runtime.drawingReferenceSchema.safeParse(base).success).toBe(true);
  });
});
