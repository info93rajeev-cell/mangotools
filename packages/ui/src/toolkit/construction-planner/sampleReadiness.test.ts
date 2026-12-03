import { createMemoryProjectStore } from '@mangotools/runtime';
import { describe, expect, it, vi } from 'vitest';
import { drawingGroupStatus } from './drawingGroupStatus.ts';
import { saveMemberRevision } from './memberCalculation.ts';
import { PlannerSession } from './plannerSession.ts';
import { projectActions } from './projectActions.ts';
import { projectSheets } from './projectModel.ts';
import { createSampleProject } from './sampleData.ts';

vi.mock('./memberCalculation.ts', () => ({ saveMemberRevision: vi.fn(async () => {}) }));
describe('Sample readiness and real drawing states', () => {
  it('loads the sample through the same calculate/save path as manual entry', async () => {
    const session = new PlannerSession(createMemoryProjectStore(), () => {});
    await projectActions(session, async () => {}).loadSample();
    expect(saveMemberRevision).toHaveBeenCalledWith(session, session.project?.revisions[0].members);
  });
  it('preserves category metadata and requires known bytes for Uploaded', () => {
    const sample = createSampleProject();
    const missing = projectSheets(sample, new Set());
    expect(missing.find((sheet) => sheet.sheetNumber === 'A-01')?.category).toBe('architectural');
    expect(missing.every((sheet) => sheet.status === 'Pending')).toBe(true);
    expect(drawingGroupStatus(missing)).toContain('Reference only — file not attached');
    const attached = projectSheets(sample, new Set([sample.drawings[0].id]));
    expect(drawingGroupStatus(attached.slice(0, 1))).toBe('1 sheet · Uploaded');
  });
});
