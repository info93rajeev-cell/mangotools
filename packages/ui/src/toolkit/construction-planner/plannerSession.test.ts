import { createMemoryProjectStore } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { PlannerSession } from './plannerSession.ts';
import { createEmptyProject, projectMetrics, projectOverview } from './projectModel.ts';

describe('Real construction project lifecycle', () => {
  it('starts empty, persists rapid independent edits, and reopens all overview fields', async () => {
    const store = createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    await session.install(createEmptyProject('project-a', '2026-11-29'));
    const first = session.update((p) => ({ ...p, name: 'Real site' }));
    const second = session.update((p) => ({
      ...p,
      overview: { ...projectOverview(p), location: 'Varanasi' },
    }));
    await Promise.all([first, second]);
    const saved = await store.getProject('project-a');
    expect(saved?.name).toBe('Real site');
    expect(saved?.overview?.location).toBe('Varanasi');
    expect(saved?.version).toBe(3);
    expect(projectMetrics(saved).totalMembers).toBe(0);
  });
  it('keeps the last stored project after a failed save and reports unsaved data', async () => {
    const store = createMemoryProjectStore();
    const original = createEmptyProject('project-a', '2026-11-29');
    await store.saveProject(original);
    const failing = {
      ...store,
      saveProject: async () => {
        throw new Error('Storage full');
      },
    };
    const session = new PlannerSession(failing, () => {});
    await session.open('project-a');
    await expect(session.update((p) => ({ ...p, name: 'Unsaved' }))).rejects.toThrow(
      'Storage full',
    );
    await expect(session.flush()).rejects.toThrow('Storage full');
    expect((await store.getProject('project-a'))?.name).toBe(original.name);
  });
  it('keeps the entries of two open tabs', async () => {
    const store = createMemoryProjectStore();
    const a = new PlannerSession(store, () => {});
    const b = new PlannerSession(store, () => {});
    await a.install(createEmptyProject('p', '2026-11-29'));
    await b.open('p');
    await a.update((p) => ({ ...p, name: 'From A' }));
    await b.update((p) => ({ ...p, overview: { ...projectOverview(p), location: 'From B' } }));
    const saved = await store.getProject('p');
    expect(saved?.name).toBe('From A');
    expect(saved?.overview?.location).toBe('From B');
    await a.catchUp();
    expect(a.project?.overview?.location).toBe('From B');
  });
});
