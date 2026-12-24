import { plainNumber } from './moneyInput.ts';

export type AreaUnit = 'sqft' | 'gaj' | 'sqm';

const SQ_FT_PER_GAJ = 9;
const SQ_FT_PER_SQM = 1 / 0.09290304;
const QUANTITY_PATTERN = /^\d{1,12}(\.\d{1,4})?$/;

function trimTrailingZeros(value: string): string {
  if (!value.includes('.')) return value;
  return value.replace(/\.?0+$/, '');
}

function roundTwo(value: number): string {
  return trimTrailingZeros(value.toFixed(2));
}

/** "30x40" is how people know their house, so length times width is worked out for them. */
export function multipliedArea(raw: string): string {
  const typed = plainNumber(raw);
  const sides = /^(\d{1,5}(?:\.\d{1,2})?)[x×*](\d{1,5}(?:\.\d{1,2})?)$/i.exec(typed);
  return sides ? roundTwo(Number(sides[1]) * Number(sides[2])) : typed;
}

export function parsePositiveDecimal(raw: string): number | null {
  const trimmed = multipliedArea(raw);
  if (!QUANTITY_PATTERN.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function toSqFtString(raw: string, unit: AreaUnit): string | null {
  const value = parsePositiveDecimal(raw);
  if (value === null) return null;
  if (unit === 'sqft') return trimTrailingZeros(multipliedArea(raw));
  const sqFt = unit === 'gaj' ? value * SQ_FT_PER_GAJ : value * SQ_FT_PER_SQM;
  const formatted = roundTwo(sqFt);
  return QUANTITY_PATTERN.test(formatted) && Number(formatted) > 0 ? formatted : null;
}

export function areaEquivalents(
  raw: string,
  unit: AreaUnit,
): { sqft: string; gaj: string; sqm: string } | null {
  const sqFtStr = toSqFtString(raw, unit);
  if (!sqFtStr) return null;
  const sqFt = Number(sqFtStr);
  return {
    sqft: sqFtStr,
    gaj: roundTwo(sqFt / SQ_FT_PER_GAJ),
    sqm: roundTwo(sqFt / SQ_FT_PER_SQM),
  };
}

/** The same area in another unit, for the box. Text that is not a number stays as it is. */
export function convertArea(raw: string, from: AreaUnit, to: AreaUnit): string {
  if (from === to) return raw;
  const equal = areaEquivalents(raw, from);
  return equal ? equal[to] : raw;
}
