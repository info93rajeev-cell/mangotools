import { createMemoryProjectStore, exportProject } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { attachDrawingBatch, drawingBundleSize } from './drawingBatch.ts';
import { clampDrawingZoom, fitDrawingZoom, rasterDrawingZoom } from './drawingViewGeometry.ts';
import { PlannerSession } from './plannerSession.ts';
import { createEmptyProject } from './projectModel.ts';

describe('Drawing viewing and bounded intake', () => {
  it('fits actual aspect ratio and allows 500 percent without excessive raster allocation', () => {
    expect(clampDrawingZoom(9)).toBe(5);
    expect(fitDrawingZoom(425, 800, 850, 1200, 'width')).toBe(0.5);
    expect(fitDrawingZoom(425, 300, 850, 1200, 'page')).toBe(0.25);
    const raster = rasterDrawingZoom(850, 1200, 5);
    expect(raster).toBeLessThan(5);
    expect(850 * 1200 * raster * raster).toBeLessThanOrEqual(16000000);
  });
  it('matches the existing runtime bundle byte count including base64 overhead', () => {
    const project = createEmptyProject('batch-size', '2026-12-03');
    project.drawings = [
      {
        id: 's1',
        fileName: 'one.pdf',
        fileSizeBytes: 4,
        mimeType: 'application/pdf',
        uploadedAt: '',
      },
    ];
    const bytes = new Uint8Array([1, 2, 3, 4]).buffer;
    const actual = new Blob([
      exportProject(project, { includeDrawings: true, drawingBinaries: new Map([['s1', bytes]]) }),
    ]).size;
    expect(drawingBundleSize(project, new Map([['s1', 4]]))).toBe(actual);
  });
  it('saves a multi-file batch once and leaves it intact when any file is invalid', async () => {
    const store = createMemoryProjectStore();
    let saves = 0;
    const session = new PlannerSession(
      {
        ...store,
        saveProject: async (...args) => {
          saves++;
          await store.saveProject(...args);
        },
      },
      () => {},
    );
    await session.install(createEmptyProject('batch-atomic', '2026-12-03'));
    const entries = ['S-01', 'S-02'].map((id) => ({
      sheet: {
        id,
        name: id,
        sheetNumber: id,
        category: 'structural' as const,
        revision: 'R1',
        uploadedAt: '',
        status: 'Uploaded' as const,
      },
      file: new File(['%PDF-1.7\n' + id], `${id}.pdf`),
    }));
    await attachDrawingBatch(session, entries);
    expect(saves).toBe(1);
    expect(session.project?.drawings).toHaveLength(2);
    expect(await store.getDrawing('batch-atomic', 'S-02')).toEqual(
      await entries[1].file.arrayBuffer(),
    );
    await expect(
      attachDrawingBatch(session, [{ ...entries[0], file: new File(['bad'], 'bad.pdf') }]),
    ).rejects.toThrow();
    expect(saves).toBe(1);
    expect(session.project?.drawings).toHaveLength(2);
  });
  it('rejects encoded bundles over 25 MB before saving any selected file', async () => {
    const session = new PlannerSession(createMemoryProjectStore(), () => {});
    await session.install(createEmptyProject('batch-limit', '2026-12-03'));
    const content = new Uint8Array(10 * 1024 * 1024);
    content.set(new TextEncoder().encode('%PDF-1.7'));
    const entries = ['A', 'B'].map((id) => ({
      sheet: {
        id,
        name: id,
        sheetNumber: id,
        category: 'structural' as const,
        revision: 'R1',
        uploadedAt: '',
        status: 'Uploaded' as const,
      },
      file: new File([content], `${id}.pdf`),
    }));
    await expect(attachDrawingBatch(session, entries)).rejects.toThrow('25 MB');
    expect(session.project?.drawings).toEqual([]);
  });
});
