import type { SiteLanguage } from './siteStrings.ts';

const MONTHS_HI = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
] as const;

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function parseCalendarDate(
  isoDate: string,
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function formatIndianNumber(raw: string): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(raw.trim());
  if (!match) return raw;
  const sign = match[1] ?? '';
  const integer = (match[2] ?? '0').replace(/^0+(?=\d)/, '');
  const fraction = match[3];
  const grouped =
    integer.length <= 3
      ? integer
      : `${integer.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${integer.slice(-3)}`;
  return fraction ? `${sign}${grouped}.${fraction}` : `${sign}${grouped}`;
}

export function formatInr(raw: string): string {
  const cleaned = raw.trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) return `₹${cleaned}`;
  const sign = match[1] ? '−' : '';
  const fraction = match[3] ?? '';
  const normalized =
    !fraction || /^0+$/.test(fraction) ? (match[2] ?? '0') : `${match[2]}.${fraction}`;
  return `${sign}₹${formatIndianNumber(normalized)}`;
}

export function formatSiteDate(isoDate: string, lang: SiteLanguage): string {
  const parsed = parseCalendarDate(isoDate);
  if (!parsed) return isoDate;
  const months = lang === 'hi' ? MONTHS_HI : MONTHS_EN;
  const monthName = months[parsed.month - 1] ?? '';
  return `${parsed.day} ${monthName} ${parsed.year}`;
}

export function addCalendarDays(isoDate: string, days: number): string {
  const parsed = parseCalendarDate(isoDate);
  if (!parsed) return isoDate;
  const utc = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calendarDaysBetween(startIso: string, endIso: string): number {
  const start = parseCalendarDate(startIso);
  const end = parseCalendarDate(endIso);
  if (!start || !end) return 0;
  const startMs = Date.UTC(start.year, start.month - 1, start.day);
  const endMs = Date.UTC(end.year, end.month - 1, end.day);
  return Math.round((endMs - startMs) / 86_400_000);
}

export function localTodayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const SHORT_HI = [
  'जन.',
  'फ़र.',
  'मार्च',
  'अप्रै.',
  'मई',
  'जून',
  'जुला.',
  'अग.',
  'सितं.',
  'अक्टू.',
  'नवं.',
  'दिस.',
] as const;

/** For tables: short month, and the year only when it is not the current one. */
export function formatTableDate(isoDate: string, lang: SiteLanguage): string {
  const parsed = parseCalendarDate(isoDate);
  if (!parsed) return isoDate;
  const month =
    lang === 'hi'
      ? (SHORT_HI[parsed.month - 1] ?? '')
      : (MONTHS_EN[parsed.month - 1]?.slice(0, 3) ?? '');
  const year = String(parsed.year) === localTodayIso().slice(0, 4) ? '' : ` ${parsed.year}`;
  return `${parsed.day} ${month}${year}`;
}
