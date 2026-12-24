import type { BillCut, PartPayment, SiteManagement } from '@mangotools/runtime';
import { paise, paymentProof, rupees } from './contract.ts';

type Bill = { id: string; date: string } & Partial<
  Record<'amount' | 'paidAmount', string> & { payments: PartPayment[]; cuts: BillCut[] }
>;
export type BillList = 'materials' | 'expenses';

export function billState(bill: Bill) {
  const first = paise(bill.paidAmount ?? '') ?? 0n;
  const paid = (bill.payments ?? []).reduce((sum, p) => sum + (paise(p.amount) ?? 0n), first);
  const cut = (bill.cuts ?? []).reduce((sum, c) => sum + (paise(c.amount) ?? 0n), 0n);
  return { paid, cut, remaining: (paise(bill.amount ?? '') ?? 0n) - paid - cut };
}

function change<T extends Bill>(rows: T[], id: string, edit: (row: T) => T): T[] {
  return rows.map((row) => (row.id === id ? edit(row) : row));
}

/** Adds one dated part payment. Anything above what is left on the bill is refused. */
export function payBill(site: SiteManagement, list: BillList, id: string, part: PartPayment) {
  const amount = paise(part.amount);
  const add = <T extends Bill>(row: T): T => {
    const known = row.payments?.some((p) => p.id === part.id);
    if (!amount || known || part.date < row.date || amount > billState(row).remaining) return row;
    const entry = { id: part.id, date: part.date, amount: rupees(amount), ...paymentProof(part) };
    return { ...row, payments: [...(row.payments ?? []), entry] };
  };
  return list === 'materials'
    ? { ...site, materials: change(site.materials, id, add) }
    : { ...site, expenses: change(site.expenses, id, add) };
}

export function removeBillPayment(
  site: SiteManagement,
  list: BillList,
  id: string,
  paymentId: string,
) {
  const drop = <T extends Bill>(row: T): T => {
    const { payments, ...rest } = row;
    const kept = (payments ?? []).filter((p) => p.id !== paymentId);
    return (kept.length ? { ...rest, payments: kept } : rest) as T;
  };
  return list === 'materials'
    ? { ...site, materials: change(site.materials, id, drop) }
    : { ...site, expenses: change(site.expenses, id, drop) };
}
