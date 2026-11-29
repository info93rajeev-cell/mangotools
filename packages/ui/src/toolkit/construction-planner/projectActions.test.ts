import { createMemoryProjectStore, exportStoredProject, importProject } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { PlannerSession } from './plannerSession.ts';
import { projectActions } from './projectActions.ts';
import { createEmptyProject } from './projectModel.ts';

describe('Construction UI actions through durable storage', () => {
  it('attaches without a separate drawing write or rollback step', async () => {
    const store = createMemoryProjectStore();
    const guarded = {
      ...store,
      saveDrawing: async () => {
        throw new Error('Separate file write is not atomic');
      },
    };
    const session = new PlannerSession(guarded, () => {});
    await session.install(createEmptyProject('atomic-ui', '2026-11-29'));
    const file = new File(['%PDF-1.7\natomic'], 'atomic.pdf', { type: 'application/pdf' });
    await projectActions(session, async () => {}).addDrawing(
      {
        id: 'sheet',
        name: 'Atomic',
        sheetNumber: 'S1',
        category: 'structural',
        revision: 'R1',
        uploadedAt: '',
        status: 'Uploaded',
      },
      file,
    );
    expect(await store.getDrawing('atomic-ui', 'sheet')).toEqual(await file.arrayBuffer());
  });
  it('keeps the earlier file when a conflicting replacement cannot save', async () => {
    const store = createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    const project = createEmptyProject('conflicting-file', '2026-11-29');
    project.drawings = [
      {
        id: 'same',
        fileName: 'original.pdf',
        fileSizeBytes: 3,
        mimeType: 'application/pdf',
        uploadedAt: '',
        status: 'Uploaded',
      },
    ];
    await session.install(project);
    const oldBytes = new Uint8Array([1, 2, 3]).buffer;
    await store.saveDrawing(project.id, 'same', oldBytes);
    await store.saveProject({ ...project, name: 'Saved by another tab' });
    const sheet = {
      id: 'same',
      name: 'Replacement',
      sheetNumber: 'S1',
      category: 'structural' as const,
      revision: 'R2',
      uploadedAt: '',
      status: 'Uploaded' as const,
    };
    await expect(
      projectActions(session, async () => {}).addDrawing(
        sheet,
        new File(['new'], 'new.pdf', { type: 'application/pdf' }),
      ),
    ).rejects.toThrow('another tab');
    expect(await store.getDrawing(project.id, 'same')).toEqual(oldBytes);
    expect((await store.getProject(project.id))?.drawings[0]?.fileName).toBe('original.pdf');
  });
  it('reattaches an existing pending sheet without duplicating its identity', async () => {
    const store = createMemoryProjectStore();
    const session = new PlannerSession(store, () => {});
    const project = createEmptyProject('reattach', '2026-11-29');
    project.drawings = [
      {
        id: 'same',
        fileName: 'missing.pdf',
        fileSizeBytes: 1,
        mimeType: 'application/pdf',
        uploadedAt: '',
        status: 'Pending',
      },
    ];
    await session.install(project);
    const sheet = {
      id: 'same',
      name: 'Reattached',
      sheetNumber: 'S1',
      category: 'structural' as const,
      revision: 'R2',
      uploadedAt: '2026-11-29',
      status: 'Uploaded' as const,
    };
    const file = new File(['%PDF-1.7\nrestored'], 'restored.pdf', { type: 'application/pdf' });
    await projectActions(session, async () => {}).addDrawing(sheet, file);
    expect(session.project?.drawings).toHaveLength(1);
    expect(session.project?.drawings[0]?.fileName).toBe('restored.pdf');
    expect(await store.getDrawing(project.id, 'same')).toEqual(await file.arrayBuffer());
  });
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
