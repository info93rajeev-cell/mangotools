import type { SiteManagement } from '@mangotools/runtime';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { removeEntry, restorer } from './removeEntry.ts';
import { useSay } from './SavedNotice.tsx';
import type { SiteLanguage } from './siteStrings.ts';

/** Deletes one entry and offers it back for a few seconds. */
export function useRemoval(
  site: SiteManagement,
  lang: SiteLanguage,
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>,
) {
  const say = useSay();
  return async (list: 'materials' | 'expenses' | 'workerPayments', id: string, what: string) => {
    const restore = restorer(site, list, id);
    await onUpdateSite((prev) => removeEntry(prev, list, id));
    say(`${mt.deleted[lang]}: ${what}`, () => void onUpdateSite(restore));
  };
}

export type RowAction = { id: string; mode: 'edit' | 'delete' } | null;

/** Newest day first; of one day, the last written first. */
export const newestFirst = <T extends { date: string }>(rows: readonly T[]): T[] =>
  [...rows].reverse().sort((a, b) => b.date.localeCompare(a.date));
