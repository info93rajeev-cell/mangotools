import { describe, expect, it } from 'vitest';
import { bbsCsv, csvCell } from './bbsReport.ts';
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
});
