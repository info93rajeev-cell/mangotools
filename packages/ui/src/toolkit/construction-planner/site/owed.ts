import type { SiteManagement } from '@mangotools/runtime';
import { billState } from './billPayments.ts';
import { paise, rupees } from './contract.ts';
import { promises } from './extraWork.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import type { SiteLedgerWorkerSummary } from './siteEngineSchemas.ts';
import type { SiteLanguage } from './siteStrings.ts';

export type Payee = 'worker' | 'shop' | 'contractor' | 'other';

export interface Owed {
  who: Payee;
  /** Worker id, shop name or expense id. */
  key: string;
  name: string;
  amount: string;
}

/** Unpaid material bills, grouped by the shop's name. */
export function shopBills(site: SiteManagement) {
  const shops = new Map<string, { bills: SiteManagement['materials']; due: bigint }>();
  for (const bill of site.materials) {
    const { remaining } = billState(bill);
    if (!bill.amount || remaining <= 0n) continue;
    const name = bill.supplier?.trim() ?? '';
    const shop = shops.get(name) ?? { bills: [], due: 0n };
    shops.set(name, { bills: [...shop.bills, bill], due: shop.due + remaining });
  }
  return [...shops].map(([name, shop]) => ({ name, ...shop }));
}

export const unpaidExpenses = (site: SiteManagement) =>
  site.expenses.filter((e) => billState(e).remaining > 0n);

/** One line for each person or shop still to be paid. */
export function whoIsOwed(
  site: SiteManagement,
  workers: readonly SiteLedgerWorkerSummary[],
  lang: SiteLanguage,
): Owed[] {
  const people = workers.flatMap((row): Owed[] => {
    const worker = site.workers.find((w) => w.id === row.workerId);
    if (!worker || (paise(row.balance) ?? 0n) <= 0n) return [];
    const name = `${worker.name} · ${worker.trade}`;
    return [{ who: 'worker', key: worker.id, name, amount: row.balance }];
  });
  const shops = shopBills(site).map(
    (shop): Owed => ({
      who: 'shop',
      key: shop.name,
      name: shop.name || mt.noShopName[lang],
      amount: rupees(shop.due),
    }),
  );
  const { due } = promises(site);
  const contractor: Owed[] = due
    ? [{ who: 'contractor', key: '', name: mt.whoContractor[lang], amount: rupees(due) }]
    : [];
  const others = unpaidExpenses(site).map(
    (e): Owed => ({
      who: 'other',
      key: e.id,
      name: e.description,
      amount: rupees(billState(e).remaining),
    }),
  );
  return [...people, ...shops, ...contractor, ...others];
}
