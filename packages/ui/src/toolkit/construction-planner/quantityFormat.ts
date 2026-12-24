import { formatIndianNumber, formatSiteDate, localTodayIso } from './site/siteFormat.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

/** Presentation only: preserve the source decimal string in stored calculation results. */
export function formatQuantity(raw: string, decimals = 3): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(raw);
  if (!match) return raw;
  const fraction = (match[3] ?? '').padEnd(decimals + 1, '0');
  const digits = match[2] + fraction.slice(0, decimals);
  const rounded = BigInt(digits) + (fraction[decimals] >= '5' ? 1n : 0n);
  const padded = rounded.toString().padStart(decimals + 1, '0');
  const number = decimals ? `${padded.slice(0, -decimals)}.${padded.slice(-decimals)}` : padded;
  return `${match[1] && rounded !== 0n ? '-' : ''}${number}`;
}

/** "23 दिसंबर 2026" or "23 Dec 2026"; the time only where the order of saves matters. */
export function formatPlannerDate(
  raw: string,
  includeTime = true,
  lang: SiteLanguage = 'en',
): string {
  const date = new Date(raw);
  if (!Number.isFinite(date.getTime())) return '';
  const day =
    lang === 'hi'
      ? formatSiteDate(localTodayIso(date), lang)
      : new Intl.DateTimeFormat('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(date);
  if (!includeTime) return day;
  const time = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(date)
    .toLowerCase();
  return `${day}, ${time}`;
}

/** A weight or volume for the screen: fewer decimals, Indian commas. */
export function screenNumber(raw: string, decimals = 1): string {
  return formatIndianNumber(formatQuantity(raw, decimals));
}

export function bbsDecimals(key: string): number | undefined {
  if (['diameterMm', 'calculatedCuttingLengthMm', 'singleBarCuttingLengthMm'].includes(key))
    return 0;
  if (
    [
      'singleBarCuttingLengthM',
      'totalLengthM',
      'unitWeightKgPerM',
      'totalWeightKg',
      'totalWeightTonnes',
    ].includes(key)
  )
    return 3;
  return undefined;
}

export function formatBbsValue(key: string, raw: string): string {
  if (key === 'memberType') return raw.charAt(0).toUpperCase() + raw.slice(1);
  const decimals = bbsDecimals(key);
  return decimals === undefined ? raw : formatQuantity(raw, decimals);
}
