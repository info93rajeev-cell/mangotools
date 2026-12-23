import { describe, expect, it } from 'vitest';
import { amountInWords, spokenAmount } from './amountWords.ts';
import { convertArea } from './areaConverter.ts';
import { storeysFromOverview } from './ownerProject.ts';
import { oddNumberQuestion } from './wizardChecks.ts';

describe('amounts as people say them', () => {
  it('reads lakh and crore in both languages', () => {
    const cases: [string, string][] = [
      ['30 लाख', '3000000'],
      ['३० लाख', '3000000'],
      ['30लाख', '3000000'],
      ['1 करोड़', '10000000'],
      ['1 करोड़ 20 लाख', '12000000'],
      ['1.5 crore', '15000000'],
      ['₹30,00,000', '3000000'],
      ['२५०००००', '2500000'],
      ['50 हज़ार', '50000'],
      ['2500000.50', '2500000.50'],
    ];
    for (const [typed, plain] of cases) expect(spokenAmount(typed), typed).toBe(plain);
    expect(spokenAmount('30 घर')).not.toMatch(/^\d+$/);
  });

  it('says the amount in words', () => {
    expect(amountInWords('3000000', 'hi')).toBe('30 लाख रुपये');
    expect(amountInWords('12050000', 'en')).toBe('1 crore 20 lakh 50 thousand rupees');
    expect(amountInWords('30', 'hi')).toBe('30 रुपये');
  });
});

describe('questions about odd numbers', () => {
  const ask = (step: number, areaInput: string, budget = '', areaUnit: 'sqft' | 'gaj' = 'sqft') =>
    oddNumberQuestion(step, { areaInput, areaUnit, budget }, 'en');
  it('asks about a tiny or huge house and budget, and about nothing else', () => {
    expect(ask(2, '10')).toContain('very small');
    expect(ask(2, '30x40')).toBe('');
    expect(ask(2, '1000', '', 'gaj')).toBe('');
    expect(ask(2, '9000', '', 'gaj')).toContain('very large');
    expect(ask(5, '1000', '30')).toContain('30 rupees');
    expect(ask(5, '1000', '30 lakh')).toBe('');
    expect(ask(5, '1000', '')).toBe('');
  });
  it('converts the number with the unit', () => {
    expect(convertArea('900', 'sqft', 'gaj')).toBe('100');
    expect(convertArea('abc', 'sqft', 'gaj')).toBe('abc');
  });
});

it('reads the floors of the project form', () => {
  expect(storeysFromOverview('G (Ground only)')).toBe(1);
  expect(storeysFromOverview('3 (G + 3)')).toBe(4);
  expect(storeysFromOverview('G+6')).toBe(7);
  expect(storeysFromOverview('')).toBeNull();
});
