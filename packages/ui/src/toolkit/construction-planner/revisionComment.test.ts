import { describe, expect, it } from 'vitest';
import { SCREEN_BBS_COLUMNS } from './BbsSchedule.tsx';
import { BBS_COLUMNS } from './bbsReport.ts';
import { revisionComment } from './revisionComment.ts';
import { createSampleProject } from './sampleData.ts';

describe('Readable saved revision changes', () => {
  const members = createSampleProject().revisions[0].members;
  it('names additions and removals without hiding CSV identities', () => {
    expect(revisionComment([], [members[0]])).toBe(`Added ${members[0].label}`);
    expect(revisionComment([members[0]], [])).toBe(`Removed ${members[0].label}`);
    expect(BBS_COLUMNS.some(([key]) => key === 'memberId')).toBe(true);
    expect(SCREEN_BBS_COLUMNS.some(([key]) => String(key) === 'memberId')).toBe(false);
  });
  it('names a count edit and a regular input edit', () => {
    const before = members[0];
    const next = { ...before, count: { ...before.count, value: 2 } };
    expect(revisionComment([before], [next])).toBe(`Edited ${before.label}: count 12 → 2`);
    expect(revisionComment([before], [{ ...before, label: 'F-new' }])).toBe('Edited F-new');
  });
});
