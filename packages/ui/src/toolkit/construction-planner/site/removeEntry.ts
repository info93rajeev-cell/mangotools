import type { BillCut, MaterialMovement, SiteManagement } from '@mangotools/runtime';

type ListName = 'materials' | 'expenses' | 'workerPayments';
type Entry<K extends ListName> = SiteManagement[K][number];

function insertAt<T extends { id: string }>(rows: T[], row: T, index: number): T[] {
  if (rows.some((r) => r.id === row.id)) return rows;
  return [...rows.slice(0, index), row, ...rows.slice(index)];
}

function withoutCut(bill: MaterialMovement, id: string): MaterialMovement {
  if (!bill.cuts?.some((c) => c.id === id)) return bill;
  const { cuts, ...rest } = bill;
  const kept = cuts.filter((c) => c.id !== id);
  return kept.length ? { ...rest, cuts: kept } : rest;
}

/** Takes one entry out. A return also gives back what it had taken off a bill. */
export function removeEntry(site: SiteManagement, list: ListName, id: string): SiteManagement {
  const rows = (site[list] as { id: string }[]).filter((row) => row.id !== id);
  const next = { ...site, [list]: rows } as SiteManagement;
  if (list !== 'materials') return next;
  return { ...next, materials: next.materials.map((bill) => withoutCut(bill, id)) };
}

/** The change that puts a just removed entry back where it was. */
export function restorer<K extends ListName>(before: SiteManagement, list: K, id: string) {
  const rows = before[list] as Entry<K>[];
  const index = rows.findIndex((row) => row.id === id);
  const row = rows[index];
  const cuts: [string, BillCut][] = before.materials.flatMap((bill) =>
    (bill.cuts ?? []).filter((c) => c.id === id).map((c): [string, BillCut] => [bill.id, c]),
  );
  return (site: SiteManagement): SiteManagement => {
    if (!row) return site;
    const next = { ...site, [list]: insertAt(site[list] as Entry<K>[], row, index) };
    if (!cuts.length) return next;
    const materials = next.materials.map((bill) => {
      const cut = cuts.find(([billId]) => billId === bill.id)?.[1];
      return cut ? { ...bill, cuts: insertAt(bill.cuts ?? [], cut, 0) } : bill;
    });
    return { ...next, materials };
  };
}
