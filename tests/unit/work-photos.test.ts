import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { isWorkPhoto } from '../../packages/runtime/src/construction-planner/work-photo.ts';
import type { BuildModel, ConstructionProject } from '../../packages/runtime/src/index.ts';
import {
  createMemoryProjectStore,
  exportProject,
  exportStoredProject,
  importProject,
} from '../../packages/runtime/src/index.ts';
import {
  recordPartStep,
  undoLastPartStep,
} from '../../packages/ui/src/toolkit/construction-planner/model/modelActions.ts';
import { targetSize } from '../../packages/ui/src/toolkit/construction-planner/model/photoSize.ts';
import { photoError } from '../../packages/ui/src/toolkit/construction-planner/model/photoStrings.ts';
import { PlannerSession } from '../../packages/ui/src/toolkit/construction-planner/plannerSession.ts';
import { createEmptyProject } from '../../packages/ui/src/toolkit/construction-planner/projectModel.ts';

const jpeg = readFileSync('tests/artifacts/screenshots/cp5-home-1366-dark-en.jpg').toString(
  'base64',
);
const model: BuildModel = {
  rooms: [],
  parts: [
    {
      id: 'w',
      mark: 'Wall 1',
      kind: 'wall',
      level: 0,
      roomIds: [],
      confirmed: true,
      boxes: [],
      log: [],
    },
  ],
};
const entry = { date: '2026-12-22', note: 'work note', photos: [jpeg, jpeg, jpeg] };
const withImages = recordPartStep(model, 'w', entry);
const p: ConstructionProject = {
  ...createEmptyProject('test', '2026-12-22'),
  buildModel: withImages,
};

it('fits both orientations without upscaling and rejects non-JPEG or EXIF payloads', () => {
  expect(targetSize(3200, 2000)).toEqual([1600, 1000]);
  expect(targetSize(1000, 3200)).toEqual([500, 1600]);
  expect(targetSize(640, 480)).toEqual([640, 480]);
  expect(isWorkPhoto(jpeg)).toBe(true);
  expect(isWorkPhoto('not a photo')).toBe(false);
  const data = atob(jpeg);
  const exif = btoa(`${data.slice(0, 2)}\xff\xe1\x00\x08Exif\0\0${data.slice(2)}`);
  expect(isWorkPhoto(exif)).toBe(false);
  expect(() => importProject(exportProject(p).replace(jpeg, exif))).toThrow();
});
it('backs up all three photos only with attachments and still imports old backups', async () => {
  const store = createMemoryProjectStore();
  await store.saveProject(p);
  for (const include of [true, false]) {
    const data = await exportStoredProject(store, p, include);
    expect(data.includes(jpeg)).toBe(include);
    const result = importProject(data);
    if (result.status !== 'success') throw Error();
    const saved = result.project.buildModel?.parts[0].log[0];
    expect(saved?.photos?.length ?? 0).toBe(include ? 3 : 0);
    expect(saved?.note).toBe(entry.note);
  }
  expect(importProject(exportProject({ ...p, buildModel: model })).status).toBe('success');
  expect(() =>
    exportProject({
      ...p,
      buildModel: recordPartStep(model, 'w', { ...entry, photos: ['A'.repeat(25 * 1024 * 1024)] }),
    }),
  ).toThrow('25 MB');
});
it('limits step photos and requires confirmation of the exact photographed entry before undo', () => {
  expect(() => recordPartStep(model, 'w', { ...entry, photos: [...entry.photos, jpeg] })).toThrow();
  expect(() => undoLastPartStep(withImages, 'w')).toThrow();
  expect(() => undoLastPartStep(withImages, 'w', 'other')).toThrow();
  expect(undoLastPartStep(withImages, 'w', withImages.parts[0].log[0].id).parts[0].log).toEqual([]);
});
it('quota failure leaves the previous step safe and lets the same draft be retried', async () => {
  const store = createMemoryProjectStore();
  await store.saveProject(p);
  const s = new PlannerSession(store, () => {});
  await s.open(p.id);
  const error = new DOMException('full', 'QuotaExceededError');
  vi.spyOn(store, 'saveProject').mockRejectedValueOnce(error);
  const change = (curr: ConstructionProject) => ({
    ...curr,
    buildModel: recordPartStep(withImages, 'w', entry),
  });
  await expect(s.update(change)).rejects.toThrow();
  expect(photoError(error, 'hi')).toContain('जगह');
  expect(s.project?.buildModel).toEqual(withImages);
  expect((await store.getProject(p.id))?.buildModel).toEqual(withImages);
  await s.update(change);
  expect(s.project?.buildModel?.parts[0].log).toHaveLength(2);
});
