import { describe, expect, it } from 'vitest';
import { bbsCsv, bbsFileName, csvCell } from './bbsReport.ts';
import { createEmptyProject } from './projectModel.ts';

describe('construction BBS file safety', () => {
  it('quotes commas/newlines and neutralizes spreadsheet formulas in user labels', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell('a,b\nsecond')).toBe('"a,b\nsecond"');
    expect(csvCell('  +2')).toBe('"\'  +2"');
  });
  it('does not fabricate a schedule for an uncalculated revision', () => {
    const project = createEmptyProject('p', '2026-11-29T00:00:00Z');
    expect(() => bbsCsv(project, 1)).toThrow('No saved calculation');
  });
  it.each([
    [' Site A / Phase #1! ', 'site-a-phase-1'],
    ['मेरा घर', 'मेरा-घर'],
    ['', 'construction-project'],
  ])('uses the backup slug rule and the local date for "%s"', (name, slug) => {
    const localDay = new Date(2026, 11, 4, 0, 15);
    expect(bbsFileName(name, 4, localDay)).toBe(`${slug}-bbs-r4-2026-12-04.csv`);
  });
});
