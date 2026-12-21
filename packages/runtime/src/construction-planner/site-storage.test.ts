import { describe, expect, it } from 'vitest';
import { exportProject, importProject } from './export.ts';
import { CURRENT_SCHEMA_VERSION } from './schemas.ts';
import { createEmptySite, type SiteManagement } from './site-types.ts';
import { createMemoryProjectStore } from './storage.ts';
import type { ConstructionProject } from './types.ts';

const at = '2026-12-22T04:00:00Z';

function sampleSite(): SiteManagement {
  return {
    ...createEmptySite('owner'),
    stages: [
      {
        id: 'prop-removal@0',
        templateId: 'prop-removal',
        floor: 0,
        status: 'not-started',
        progressPercent: 0,
        waitDays: 21,
        checksDone: [],
      },
    ],
    plan: { builtUpAreaSqFtPerFloor: '1000', storeys: 2, startDate: '2027-01-04' },
    workers: [{ id: 'w1', name: 'राम', trade: 'mason', dailyWage: '900', active: true }],
    attendance: { '2027-01-04': { w1: { status: 'half', dailyWage: '900' } } },
    materials: [
      {
        id: 'm1',
        date: '2027-01-04',
        material: 'cement',
        unit: 'bag',
        kind: 'received',
        quantity: '50',
        amount: '20400.50',
      },
    ],
  };
}

function project(site?: SiteManagement, schemaVersion = CURRENT_SCHEMA_VERSION) {
  const value: ConstructionProject = {
    id: 'home',
    name: 'Home',
    schemaVersion,
    version: 1,
    createdAt: at,
    updatedAt: at,
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt: at, comment: 'Start', members: [] }],
    drawings: [],
  };
  return site ? { ...value, site } : value;
}

function importSite(site: unknown) {
  const bundle = { schemaVersion: CURRENT_SCHEMA_VERSION, exportedAt: at, project: project() };
  return () => importProject(JSON.stringify({ ...bundle, project: { ...bundle.project, site } }));
}

describe('site management storage', () => {
  it('round-trips every site record through a backup', () => {
    const result = importProject(exportProject(project(sampleSite())));
    if (result.status !== 'success') throw new Error('Expected import to succeed');
    expect(result.project.site).toEqual(sampleSite());
  });

  it.each([1, 2])('opens a v%i backup without inventing site records', (schemaVersion) => {
    const legacy = { schemaVersion, exportedAt: at, project: project(undefined, schemaVersion) };
    const result = importProject(JSON.stringify(legacy));
    if (result.status !== 'success') throw new Error('Expected import to succeed');
    expect(result.project.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(result.project.site).toBeUndefined();
  });

  it('saves progress without changing calculation revisions', async () => {
    const store = createMemoryProjectStore();
    await store.saveProject(project());
    await store.saveProject(project(sampleSite()));
    const saved = await store.getProject('home');
    expect(saved?.site).toEqual(sampleSite());
    expect(saved?.revisions).toEqual(project().revisions);
  });

  it('rejects unknown workers, duplicate ids, impossible dates and unsafe amounts', () => {
    const site = sampleSite();
    const worker = site.workers[0];
    const mark = { status: 'present', dailyWage: '900' };
    expect(importSite({ ...site, workers: [] })).toThrow('integrity');
    expect(importSite({ ...site, workers: [worker, worker] })).toThrow('integrity');
    expect(importSite({ ...site, attendance: { '2027-02-30': { w1: mark } } })).toThrow('Invalid');
    expect(importSite({ ...site, workers: [{ ...worker, dailyWage: '-1' }] })).toThrow('Invalid');
    expect(importSite({ ...site, workers: [{ ...worker, dailyWage: '1e3' }] })).toThrow('Invalid');
  });
});
