import {
  createMemoryProjectStore,
  exportProject,
  importProject,
  siteManagementSchema,
} from '@mangotools/runtime';
import { describe, expect, it, vi } from 'vitest';
import { PlannerSession } from '../plannerSession.ts';
import { projectActions } from '../projectActions.ts';
import { createEmptyProject } from '../projectModel.ts';
import { missedDays } from './missedDays.ts';
import { attachOwnerSitePlan, withFloors } from './ownerProject.ts';
import { createSampleSite } from './sampleSite.ts';
import { activeSiteStage } from './stageOrder.ts';

vi.mock('../memberCalculation.ts', () => ({ saveMemberRevision: vi.fn(async () => {}) }));

const setup = () => {
  const store = createMemoryProjectStore();
  const session = new PlannerSession(store, () => {});
  return { store, session, actions: projectActions(session, async () => {}) };
};
const plan = { builtUpAreaSqFtPerFloor: '1000', storeys: 3, startDate: '2026-12-01' };

describe('the sample house', () => {
  it('is one project: opened again with its entries, new only after a reset', async () => {
    const { store, session, actions } = setup();
    await actions.loadSample('owner');
    const first = session.project?.id;
    expect(session.project?.site?.role).toBe('owner');
    await session.update((p) => ({ ...p, name: 'Tried out' }));
    await actions.newProject();
    await actions.loadSample();
    expect([session.project?.id, session.project?.name]).toEqual([first, 'Tried out']);
    await actions.resetSample();
    expect(session.project?.id).not.toBe(first);
    expect((await store.listProjects()).filter((p) => p.id.startsWith('sample-'))).toHaveLength(1);
  });

  it('has valid entries that agree with its stages, and only today left to mark', () => {
    const today = '2026-12-23';
    const site = createSampleSite(today);
    expect(siteManagementSchema.safeParse(site).error).toBeUndefined();
    expect(site.workers).toHaveLength(3);
    expect(site.materials.filter((m) => m.kind === 'received')).toHaveLength(3);
    expect(activeSiteStage(site.stages, { todayIso: today })?.id).toBe('columns@1');
    expect(missedDays(site, today)).toEqual([]);
  });
});

describe('projects', () => {
  it('deletes one and opens another, or nothing', async () => {
    const { store, session, actions } = setup();
    await session.install(createEmptyProject('a', '2026-12-01'));
    await session.install(createEmptyProject('b', '2026-12-02'));
    await actions.deleteProject('b');
    expect(session.project?.id).toBe('a');
    await actions.deleteProject('a');
    expect(session.project).toBeNull();
    expect(await store.listProjects()).toEqual([]);
  });

  it('keeps an engineer an engineer, and carries floors both ways', async () => {
    const { session } = setup();
    await session.install(createEmptyProject('e', '2026-12-01'));
    const input = { projectName: 'Verma', plan, drawings: [] };
    await attachOwnerSitePlan(session, input, 'en', 'engineer');
    const made = session.project;
    if (!made?.site) throw new Error('No site');
    expect(made.site.role).toBe('engineer');
    expect(made.overview?.floors).toBe('2 (G + 2)');
    const higher = withFloors(made, '3 (G + 3)', 'en');
    expect(higher.site?.plan?.storeys).toBe(4);
    expect(higher.site?.stages.some((stage) => stage.id === 'columns@3')).toBe(true);
    const busy = {
      ...made,
      site: {
        ...made.site,
        stages: made.site.stages.map((stage) =>
          stage.id === 'columns@2' ? { ...stage, note: 'kept' } : stage,
        ),
      },
    };
    expect(() => withFloors(busy, 'G (Ground only)', 'en')).toThrow('Columns');
  });

  it('brings the new fields back from a backup', async () => {
    const { session } = setup();
    await session.install(createEmptyProject('x', '2026-12-01'));
    const site = createSampleSite('2026-12-23');
    const [stage, ...rest] = site.stages;
    if (!stage || !session.project) throw new Error('No stage');
    const full = {
      ...session.project,
      site: {
        ...site,
        stages: [{ ...stage, concreteGrade: 'M30' }, ...rest],
        issues: [{ id: 'i', date: '2026-12-20', description: 'Leak', trade: 'plumber' }],
      },
    };
    const back = importProject(exportProject(full), { existingProjectIds: [] });
    if (back.status !== 'success') throw new Error(back.status);
    expect(back.project.site?.stages[0]?.concreteGrade).toBe('M30');
    expect(back.project.site?.issues?.[0]?.trade).toBe('plumber');
    expect(back.project.site?.noWorkDays).toEqual(site.noWorkDays);
  });
});
