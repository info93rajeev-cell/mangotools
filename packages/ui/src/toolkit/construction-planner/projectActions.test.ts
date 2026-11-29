import { createMemoryProjectStore, exportStoredProject, importProject } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { PlannerSession } from './plannerSession.ts';
import { projectActions } from './projectActions.ts';
import { createEmptyProject } from './projectModel.ts';

describe('Construction UI actions through durable storage', () => {
  it('attaches actual bytes, exports and restores them as a separate active project', async () => {
    const store = createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    await session.install(createEmptyProject('original', '2026-11-29'));
    const actions = projectActions(session, async () => {});
    const drawing = new File(['%PDF-1.7\nexample'], 'real-plan.pdf', { type: 'application/pdf' });
    await actions.addDrawing(
      {
        id: 'drawing-a',
        category: 'structural',
        sheetNumber: 'S1',
        name: 'Real drawing',
        revision: 'R1',
        uploadedAt: '2026-11-29',
        status: 'Uploaded',
      },
      drawing,
    );
    const saved = await store.getProject('original');
    if (!saved) throw new Error('Project missing');
    const backup = await exportStoredProject(store, saved, true);
    const result = importProject(backup, { existingProjectIds: ['original'], onConflict: 'copy' });
    await actions.restore(result);
    expect(session.project?.id).not.toBe('original');
    expect(session.project?.drawings[0]?.status).toBe('Uploaded');
    const id = session.project?.drawings[0]?.id ?? '';
    expect(await store.getDrawing(session.project?.id ?? '', id)).toEqual(
      await drawing.arrayBuffer(),
    );
    expect(await store.listProjects()).toHaveLength(2);
  });
});
