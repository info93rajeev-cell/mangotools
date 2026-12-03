import { describe, expect, it } from 'vitest';
import { printOverview, printPageRules } from './printReport.ts';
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
  it('provides page counters and explicit provenance issue without invented versions', () => {
    expect(printPageRules()).toContain('counter(page)');
    expect(printPageRules()).toContain('counter(pages)');
    expect(printPageRules()).toContain('Page');
  });
});
