import { describe, expect, it } from 'vitest';
import { formatPlannerDate, screenNumber } from './quantityFormat.ts';
import { formatTableDate } from './site/siteFormat.ts';

describe('screen numbers and dates', () => {
  it('groups thousands the Indian way and rounds', () => {
    expect(screenNumber('125430.26')).toBe('1,25,430.3');
    expect(screenNumber('2030', 0)).toBe('2,030');
  });

  it('writes Hindi dates in words, short in tables', () => {
    const year = new Date().getFullYear();
    expect(formatPlannerDate(`${year}-12-23T10:00:00.000Z`, false, 'hi')).toBe(`23 दिसंबर ${year}`);
    expect(formatTableDate(`${year}-12-23`, 'hi')).toBe('23 दिस.');
    expect(formatTableDate(`${year}-12-23`, 'en')).toBe('23 Dec');
  });

  it('keeps the year in a table date from another year', () => {
    expect(formatTableDate('2001-12-23', 'en')).toBe('23 Dec 2001');
  });
});
