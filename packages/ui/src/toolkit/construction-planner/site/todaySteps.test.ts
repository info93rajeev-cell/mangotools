import type { SiteManagement, SiteStage } from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { materialName, storedMaterial, storedUnit } from './materialNames.ts';
import { stageTemplateById } from './stageStrings.ts';
import { todaySteps } from './TodaySteps.tsx';

const today = '2026-12-23';
const checks = stageTemplateById('columns')?.checks.map((check) => check.id) ?? [];
const stage = (done: string[]): SiteStage => ({
  id: 'columns@0',
  templateId: 'columns',
  status: 'in-progress',
  progressPercent: 0,
  checksDone: done,
});
const worker = { id: 'w', name: 'राम', trade: 'Mason', dailyWage: '900.00', active: true };
const states = (site: SiteManagement, done: string[]) =>
  todaySteps({ site, stage: stage(done), today, moneyNote: '', lang: 'hi' }).map((s) => s.state);

describe('steps for today', () => {
  it('asks for workers first, then attendance, then the checks', () => {
    const empty = createEmptySite('owner');
    expect(states(empty, [])).toEqual(['next', 'open', 'optional', 'optional']);
    const marked: SiteManagement = {
      ...empty,
      workers: [worker],
      attendance: { [today]: { w: { status: 'present', dailyWage: '900.00' } } },
    };
    expect(checks.length).toBeGreaterThan(0);
    expect(states(marked, [])).toEqual(['done', 'next', 'optional', 'optional']);
    // All checks ticked is not the end: the work still has to be marked finished.
    expect(states(marked, checks)).toEqual(['done', 'next', 'optional', 'optional']);
  });
});

describe('material names', () => {
  it('stores one word for the same item in either language', () => {
    expect(storedMaterial('सीमेंट')).toBe('cement');
    expect(storedMaterial('Cement')).toBe('cement');
    expect(storedMaterial('टाइल गोंद')).toBe('टाइल गोंद');
    expect(storedUnit('बोरी')).toBe('bag');
    expect(materialName('cement', 'hi')).toBe('सीमेंट');
  });
});
