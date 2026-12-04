import { describe, expect, it } from 'vitest';
import { printOverview, printPageRules, printProvenance } from './printReport.ts';
import { projectOverview } from './projectModel.ts';

describe('Construction report presentation', () => {
  it('omits empty overview labels without dropping standards', () => {
    const rows = printOverview({
      ...projectOverview(null),
      location: '',
      projectType: '',
      floors: '',
    });
    expect(rows.some(([label]) => label === 'Location')).toBe(false);
    expect(rows.some(([label]) => label === 'Floors')).toBe(false);
    expect(rows.some(([, value]) => value.includes('IS 456'))).toBe(true);
  });
  it('provides page counters', () => {
    expect(printPageRules()).toContain('counter(page)');
    expect(printPageRules()).toContain('counter(pages)');
    expect(printPageRules()).toContain('Page');
  });
  it('shows missing provenance as two report header rows', () => {
    expect(printProvenance()).toEqual([
      ['Engine version', 'Not recorded for this revision'],
      ['Reference data version', 'Not recorded for this revision'],
    ]);
  });
});
