import type { SiteChoice, SiteManagement } from '@mangotools/runtime';
import type { SiteScheduleOutput } from './siteEngineSchemas.ts';
import { addCalendarDays } from './siteFormat.ts';

type Schedule = Pick<SiteScheduleOutput, 'items'> | null;
export function deadline(c: SiteChoice, site: SiteManagement, schedule: Schedule) {
  if (c.decideBy) return c.decideBy;
  const item = schedule?.items.find((i) => i.id === c.stageId);
  if (item && site.plan && c.daysBefore !== undefined)
    return addCalendarDays(site.plan.startDate, item.baselineStart - c.daysBefore);
}
export function lateChoices(site: SiteManagement, schedule: Schedule, today: string) {
  return (site.choices ?? [])
    .filter((c) => !c.chosen)
    .flatMap((c) => {
      const date = deadline(c, site, schedule);
      return date && date < today ? [{ c, date }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function addChoice(site: SiteManagement, c: SiteChoice) {
  const prior = site.choices ?? [];
  if (prior.some((i) => i.id === c.id)) return site;
  return { ...site, choices: [...prior, c] };
}
export function removeChoice(site: SiteManagement, id: string) {
  return { ...site, choices: site.choices?.filter((c) => c.id !== id) };
}
export function setChosen(site: SiteManagement, id: string, chosen: boolean) {
  return { ...site, choices: site.choices?.map((c) => (c.id === id ? { ...c, chosen } : c)) };
}
