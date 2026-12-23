import { add, compare, sub, toFixedString } from '@mangotools/engine-numeric';
import { paidOnBill } from './bills.ts';
import type { LedgerInput, LedgerOutput } from './schema.ts';
import { throughEnd } from './validate.ts';

/**
 * Money still to be paid and money lying with workers, both as at the end date.
 * One person's advance never pays another person's wage or a supplier's bill,
 * so the two are never subtracted from each other.
 */
export function openDues(input: LedgerInput, workers: LedgerOutput['workers']) {
  let toPay = '0';
  let advance = '0';
  for (const row of [...input.materials, ...input.expenses]) {
    if (!throughEnd(input, row.date)) continue;
    toPay = add(
      toPay,
      sub(
        row.amount ?? '0',
        paidOnBill(row, (day) => throughEnd(input, day)),
      ),
    );
  }
  for (const { balanceToDate } of workers) {
    if (compare(balanceToDate, '0') > 0) toPay = add(toPay, balanceToDate);
    else advance = sub(advance, balanceToDate);
  }
  return { dueToPay: toFixedString(toPay, 2), workerAdvance: toFixedString(advance, 2) };
}
