import { describe, expect, it } from 'vitest';
import { cuttingMethodName, memberInputLabel, shapeDimensionLabel } from './reportLabels.ts';

describe('Construction report labels', () => {
  it('uses dimensional labels and humanizes unknown saved keys', () => {
    const keys = ['span', 'bendAllowanceB', 'A_inside', 'b_out', 'newBendLength'];
    const labels = keys.map(shapeDimensionLabel);
    expect(labels).toEqual([
      'Span (mm)',
      'Bend allowance B (mm)',
      'Inside dimension A (mm)',
      'Outside dimension B (mm)',
      'New bend length (mm)',
    ]);
    expect(labels.map((label) => `${label}: 75`).join(' ')).not.toMatch(/\b[a-z]+[A-Z][a-zA-Z]*:/);
  });

  it('uses the member form labels in the revision comparison', () => {
    expect(memberInputLabel('count')).toBe('Identical member count');
    expect(memberInputLabel('clearCoverMm')).toBe('Clear cover (mm)');
    expect(memberInputLabel('bottomMeshXBarDiameterMm')).toBe('Bottom mesh X diameter (mm)');
    expect(memberInputLabel('cuttingMethod')).toBe('Cutting-length method');
    expect(memberInputLabel('is2502KFactor')).toBe('Explicit bend factor k');
  });

  it('removes only the initial method prefix', () => {
    expect(cuttingMethodName('Method: IS 2502 (k=3)')).toBe('IS 2502 (k=3)');
    expect(cuttingMethodName('Site Practice Deductions')).toBe('Site Practice Deductions');
  });
});
