import { describe, expect, it } from 'vitest';
import { formatPlannerDate, formatQuantity } from './quantityFormat.ts';

describe('construction display precision without changing engine strings', () => {
  it.each([
    ['29.753375', 3, '29.753'],
    ['39.294', 3, '39.294'],
    ['1.2', 3, '1.200'],
    ['9.9995', 3, '10.000'],
    ['-1.2345', 3, '-1.235'],
    ['-0.0004', 3, '0.000'],
    ['9007199254740993.9995', 3, '9007199254740994.000'],
    ['2050.5', 0, '2051'],
    ['0', 3, '0.000'],
  ])('rounds %s half-up at %i decimal places', (raw, dp, shown) => {
    expect(formatQuantity(raw, dp)).toBe(shown);
  });
  it('does not turn labels into numeric output', () => {
    expect(formatQuantity('M20')).toBe('M20');
  });
  it('uses en-IN dates and the browser local timezone', () => {
    const raw = '2026-12-03T11:07:42.948Z';
    const local = new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(raw));
    expect(formatPlannerDate(raw)).toContain(local);
    expect(formatPlannerDate(raw)).not.toContain('T11:');
    expect(formatPlannerDate(raw, false)).toBe(local);
  });
});
