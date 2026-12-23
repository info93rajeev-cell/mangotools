import { add } from '@mangotools/engine-numeric';
import type { LedgerInput } from './schema.ts';

type Bill = Pick<LedgerInput['expenses'][number], 'date' | 'paidAmount' | 'laterPayments'>;

/** What the shop has taken off one bill, counted on the day of each return. */
export function creditOnBill(
  bill: { laterCredits?: Bill['laterPayments'] },
  counts: (date: string) => boolean,
): string {
  let credit = '0';
  for (const part of bill.laterCredits ?? []) {
    if (counts(part.date)) credit = add(credit, part.amount);
  }
  return credit;
}

/** Money given against one bill, counted on the day each part was paid. */
export function paidOnBill(bill: Bill, counts: (date: string) => boolean): string {
  let paid = counts(bill.date) ? (bill.paidAmount ?? '0') : '0';
  for (const part of bill.laterPayments ?? []) {
    if (counts(part.date)) paid = add(paid, part.amount);
  }
  return paid;
}
