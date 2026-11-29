import { describe, expect, it } from 'vitest';
import { createIndexedDbProjectStore, createMemoryProjectStore } from './storage.ts';
import { serialIdbFactory } from './transaction-idb-test.ts';
import type { ConstructionProject } from './types.ts';

function project(): ConstructionProject {
  return {
    id: 'atomic',
    name: 'Atomic',
    version: 1,
    schemaVersion: 1,
    createdAt: '',
    updatedAt: '',
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt: '', comment: '', members: [] }],
    drawings: [
      {
        id: 'sheet',
        fileName: 'old.pdf',
        fileSizeBytes: 3,
        mimeType: 'application/pdf',
        uploadedAt: '',
      },
    ],
  };
}
for (const driver of ['memory', 'indexeddb'] as const) {
  describe(`atomic project drawing save contract: ${driver}`, () => {
    const createStore = () =>
      driver === 'memory'
        ? createMemoryProjectStore()
        : createIndexedDbProjectStore(serialIdbFactory());
    it('commits drawing bytes with the new metadata', async () => {
      const store = createStore();
      const input = project();
      const bytes = new Uint8Array([1, 2, 3]).buffer;
      await store.saveProject(input, new Map([['sheet', bytes]]));
      expect(await store.getDrawing(input.id, 'sheet')).toEqual(bytes);
      expect((await store.getProject(input.id))?.drawings[0]?.fileName).toBe('old.pdf');
    });
    it('rejects orphan drawing IDs without saving either project or file', async () => {
      const store = createStore();
      await expect(
        store.saveProject(project(), new Map([['unknown', new ArrayBuffer(1)]])),
      ).rejects.toThrow('drawing');
      expect(await store.getProject('atomic')).toBeNull();
    });
    it('rejects a stale replacement without changing committed metadata or bytes', async () => {
      const store = createStore();
      const input = project();
      const bytes = new Uint8Array([1, 2, 3]).buffer;
      await store.saveProject(input, new Map([['sheet', bytes]]));
      await store.saveProject({ ...input, name: 'Other tab' });
      await expect(
        store.saveProject({ ...input, name: 'Stale' }, new Map([['sheet', new ArrayBuffer(8)]])),
      ).rejects.toThrow('another tab');
      expect((await store.getProject(input.id))?.name).toBe('Other tab');
      expect(await store.getDrawing(input.id, 'sheet')).toEqual(bytes);
    });
  });
}
