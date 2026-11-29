import { describe, expect, it } from 'vitest';
import { exportStoredProject, restoreImportedProject } from './backup.ts';
import { exportProject, importProject } from './export.ts';
import { createMemoryProjectStore } from './storage.ts';
import type { ConstructionProject } from './types.ts';

function project(): ConstructionProject {
  return {
    schemaVersion: 1,
    version: 1,
    id: 'roundtrip',
    name: 'Round trip',
    createdAt: '2026-11-29',
    updatedAt: '2026-11-29',
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt: '2026-11-29', comment: '', members: [] }],
    overview: {
      location: 'Test site',
      projectType: 'Residential',
      floors: '2',
      sitePortion: 'Block A',
      unitSystem: 'metric',
      concreteStandard: 'Reviewed',
      rebarStandard: 'Reviewed',
    },
    drawings: [
      {
        id: 'sheet',
        fileName: 'plan.png',
        fileSizeBytes: 4,
        mimeType: 'image/png',
        uploadedAt: '2026-11-29',
        category: 'structural',
        sheetNumber: 'S-1',
        title: 'Plan',
        revision: 'R2',
        status: 'Uploaded',
      },
    ],
  };
}

describe('Construction backup fidelity', () => {
  it('preserves overview and sheet metadata through an exported backup', () => {
    const original = project();
    const result = importProject(exportProject(original, { includeDrawings: false }));
    expect(result.status).toBe('success');
    if (result.status !== 'success') return;
    expect(result.project.overview).toEqual(original.overview);
    expect(result.project.drawings).toEqual(original.drawings);
  });
  it('restores exact file bytes and remaps them when imported as a copy', () => {
    const bytes = new Uint8Array([0, 128, 255, 13]).buffer;
    const text = exportProject(project(), { drawingBinaries: new Map([['sheet', bytes]]) });
    const result = importProject(text, { existingProjectIds: ['roundtrip'], onConflict: 'copy' });
    expect(result.status).toBe('success');
    if (result.status !== 'success') return;
    const id = result.project.drawings[0]?.id ?? '';
    expect(id).not.toBe('sheet');
    expect(result.drawingBinaries?.get(id)).toEqual(bytes);
  });
  it('still opens a legacy V1 metadata-only project', () => {
    const original = project();
    delete original.overview;
    original.drawings = [];
    expect(importProject(exportProject(original)).status).toBe('success');
  });
});

describe('Durable backup operations', () => {
  it('restores bytes and metadata together, supports copy and explicit replace', async () => {
    const store = createMemoryProjectStore();
    const source = project();
    const bytes = new Uint8Array([1, 4, 8, 16]).buffer;
    const text = exportProject(source, { drawingBinaries: new Map([['sheet', bytes]]) });
    await restoreImportedProject(store, importProject(text));
    expect(await store.getDrawing(source.id, 'sheet')).toEqual(bytes);
    await expect(restoreImportedProject(store, importProject(text))).rejects.toThrow(
      'already exists',
    );
    const copied = await restoreImportedProject(
      store,
      importProject(text, { existingProjectIds: [source.id], onConflict: 'copy' }),
    );
    expect(await store.getDrawing(copied.id, copied.drawings[0]?.id ?? '')).toEqual(bytes);
    source.name = 'Replaced project';
    const replaced = importProject(exportProject(source), {
      existingProjectIds: [source.id],
      onConflict: 'replace',
    });
    await restoreImportedProject(store, replaced);
    expect((await store.getProject(source.id))?.name).toBe('Replaced project');
  });
  it('does not claim to back up unavailable drawing content', async () => {
    const store = createMemoryProjectStore();
    await expect(exportStoredProject(store, project(), true)).rejects.toThrow('unavailable');
    expect(importProject(await exportStoredProject(store, project(), false)).status).toBe(
      'success',
    );
  });
});
