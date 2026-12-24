import { describe, expect, it } from 'vitest';
import { printOverview, printPageRules, printProvenance } from './printReport.ts';
import { projectOverview } from './projectModel.ts';

const revision = {
  revisionNumber: 1,
  createdAt: '2026-12-04T00:00:00Z',
  comment: '',
  members: [],
};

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
    expect(printProvenance(revision)).toEqual([
      ['Engine version', 'Not recorded for this revision'],
      ['Reference data version', 'Not recorded for this revision'],
    ]);
  });
  it('prints the versions recorded by the saved revision', () => {
    expect(
      printProvenance({
        ...revision,
        provenance: { engineVersion: '0.1.1', referenceDataVersion: 'reference-hash' },
      }),
    ).toEqual([
      ['Engine version', '0.1.1'],
      ['Reference data version', 'reference-hash'],
    ]);
  });
});
