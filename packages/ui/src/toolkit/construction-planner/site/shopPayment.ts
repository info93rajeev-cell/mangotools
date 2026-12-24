import type { PartPayment, SiteManagement } from '@mangotools/runtime';
import { billState, payBill } from './billPayments.ts';
import { paise, rupees } from './contract.ts';
import { shopBills } from './owed.ts';

export type Shop = ReturnType<typeof shopBills>[number];

/** Stable date order keeps the order in which bills were entered on the same day. */
export function splitShop(shop: Shop, amount: bigint) {
  if (amount <= 0n || amount > shop.due) return null;
  const bills = [...shop.bills].sort((a, b) => a.date.localeCompare(b.date));
  const parts = [];
  let left = amount;
  for (const bill of bills) {
    const due = billState(bill).remaining;
    const take = left < due ? left : due;
    parts.push({ bill, amount: take });
    left -= take;
    if (!left) return parts;
  }
  return null;
}

/** Use the latest site, but never silently move money to a different bill after preview. */
export function payShop(site: SiteManagement, preview: Shop, part: PartPayment) {
  const amount = paise(part.amount) ?? 0n;
  const shop = shopBills(site).find((s) => s.name === preview.name);
  if (!shop || shop.due !== preview.due) return null;
  const parts = splitShop(shop, amount);
  const shown = splitShop(preview, amount);
  if (!parts || !shown || parts.length !== shown.length) return null;
  let next = site;
  for (const [i, { bill, amount: share }] of parts.entries()) {
    const before = shown[i];
    if (
      !before ||
      before.bill.id !== bill.id ||
      before.bill.date !== bill.date ||
      before.bill.material !== bill.material ||
      before.amount !== share ||
      bill.date > part.date
    )
      return null;
    const id = `${part.id}-${i}`;
    if (bill.payments?.some((p) => p.id === id)) return null;
    next = payBill(next, 'materials', bill.id, { ...part, id, amount: rupees(share) });
  }
  return next;
}
