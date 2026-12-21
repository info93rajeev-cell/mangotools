import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createMemoryProjectStore, exportProject, importProject } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { PlannerSession } from '../plannerSession.ts';
import { createEmptyProject } from '../projectModel.ts';
import { areaEquivalents, toSqFtString } from './areaConverter.ts';
import { needsBackupReminder } from './backupReminder.ts';
import { attachOwnerSitePlan, installOwnerSiteProject } from './ownerProject.ts';
import { activeSiteStage, runSiteLedger, runSiteSchedule } from './siteEngineAdapter.ts';
import { addCalendarDays, calendarDaysBetween, formatInr, formatSiteDate } from './siteFormat.ts';
import { createSiteStages, storeyLabel } from './stageBuilder.ts';
import { STAGE_PHASES, STAGE_TEMPLATES } from './stageStrings.ts';

interface YamlTemplate {
  phases: Array<{ id: string; hi: string; en: string; budgetSharePercent: number }>;
  stages: Array<{
    id: string;
    phase: string;
    each: 'once' | 'floor';
    days: number;
    hold?: boolean;
    hi: string;
    en: string;
    checks: Array<{ id: string; hi: string; en: string }>;
  }>;
}

function extractRawChecksByStage(
  yamlText: string,
): Map<string, Array<{ id: string; hi: string; en: string }>> {
  const byStage = new Map<string, Array<{ id: string; hi: string; en: string }>>();
  let currentStageId = '';
  for (const line of yamlText.split(/\r?\n/)) {
    const stageMatch = /^\s*-\s+id:\s+(\S+)\s*$/.exec(line);
    if (stageMatch) {
      currentStageId = stageMatch[1];
      byStage.set(currentStageId, []);
      continue;
    }
    const checkMatch = /^\s*-\s+\{\s*id:\s*([^,]+),\s*hi:\s*(.+?),\s*en:\s*(.+?)\s*\}\s*$/.exec(
      line,
    );
    if (checkMatch && currentStageId) {
      byStage.get(currentStageId)?.push({
        id: checkMatch[1].trim(),
        hi: checkMatch[2].trim(),
        en: checkMatch[3].trim(),
      });
    }
  }
  return byStage;
}

describe('CP-5 site logic', () => {
  it('matches docs/construction-planner/site-stage-template.yaml when present and keeps valid structure', () => {
    expect(STAGE_PHASES).toHaveLength(6);
    expect(STAGE_PHASES.reduce((sum, p) => sum + p.budgetSharePercent, 0)).toBe(100);
    expect(STAGE_TEMPLATES).toHaveLength(26);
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
      hi: s.hi,
      en: s.en,
      checks: rawChecks.get(s.id) ?? [],
    }));
    expect(STAGE_TEMPLATES).toEqual(expectedStages);
  });

  it('builds the expected number of stages for 1, 2 and 3 storeys', () => {
    expect(createSiteStages(1)).toHaveLength(26);
    const twoStoreys = createSiteStages(2);
    expect(twoStoreys).toHaveLength(38);
    expect(twoStoreys.some((s) => s.id === 'columns@0' && s.floor === 0)).toBe(true);
    expect(twoStoreys.some((s) => s.id === 'columns@1' && s.floor === 1)).toBe(true);
    expect(createSiteStages(3)).toHaveLength(50);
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

  it('installs a valid v3 owner project that round-trips through backup export/import', async () => {
    const store = createMemoryProjectStore();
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
    expect(saved?.site?.stages).toHaveLength(38);
    expect(activeSiteStage(saved?.site?.stages ?? [])?.id).toBe('design');

    const sched = await runSiteSchedule(
      saved?.site as NonNullable<typeof saved>['site'] & object,
      '2027-01-04',
    );
    expect(sched.output.baselineTotalDays).toBe(220);
    expect(sched.output.items.find((i) => i.id === 'prop-removal@1')?.baselineStart).toBe(141);

    const ledger = await runSiteLedger(saved?.site as NonNullable<typeof saved>['site'] & object);
    expect(ledger.output.budgetRemaining).toBe('2500000.00');

    const exported = exportProject(saved as NonNullable<typeof saved>);
    const imported = importProject(exported);
    expect(imported.status).toBe('success');
    if (imported.status === 'success') {
      expect(imported.project.site).toEqual(saved?.site);
    }
  });

  it('attaches a site plan to an existing engineer project without modifying revisions', async () => {
    const store = createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    const existing = createEmptyProject('eng-1', '2026-12-01T00:00:00.000Z');
    await session.install(existing);
    await attachOwnerSitePlan(session, {
      projectName: existing.name,
      plan: { builtUpAreaSqFtPerFloor: '1200', storeys: 1, startDate: '2027-01-04' },
      drawings: [],
    });
    const saved = await store.getProject('eng-1');
    expect(saved?.revisions).toEqual(existing.revisions);
    expect(saved?.site?.stages).toHaveLength(26);
  });
});
