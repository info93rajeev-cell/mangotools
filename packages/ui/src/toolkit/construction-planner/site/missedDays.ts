import type { SiteManagement } from '@mangotools/runtime';
import { addCalendarDays } from './siteFormat.ts';

/** Older gaps are not asked about any more, because nobody remembers them surely. */
const LOOK_BACK = 7;

/** Days of the last week without any attendance, oldest first. Today has its own step. */
export function missedDays(site: SiteManagement, today: string): string[] {
  if (!site.workers.some((worker) => worker.active)) return [];
  const marked = Object.keys(site.attendance)
    .filter((day) => Object.keys(site.attendance[day] ?? {}).length > 0)
    .sort();
  const first = marked[0];
  if (!first) return [];
  const known = new Set([...marked, ...(site.noWorkDays ?? [])]);
  return Array.from({ length: LOOK_BACK }, (_, i) => addCalendarDays(today, i - LOOK_BACK)).filter(
    (day) => day > first && !known.has(day),
  );
}

/** "No work that day": it is kept, so it is not asked again. */
export function markNoWork(site: SiteManagement, day: string): SiteManagement {
  if (site.noWorkDays?.includes(day)) return site;
  return { ...site, noWorkDays: [...(site.noWorkDays ?? []), day].sort() };
}
