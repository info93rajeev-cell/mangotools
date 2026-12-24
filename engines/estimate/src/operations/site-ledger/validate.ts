import { err, ok } from '@mangotools/core';
import { add, compare } from '@mangotools/engine-numeric';
import { creditOnBill, paidOnBill } from './bills.ts';
import type { LedgerInput } from './schema.ts';

function validateWorkers(input: LedgerInput) {
  const ids = new Set<string>();
  for (const [i, worker] of input.workers.entries()) {
    if (ids.has(worker.id)) return err('ESTIMATE_DUPLICATE_ID', { path: `workers.${i}.id` });
    ids.add(worker.id);
  }
  const marks = new Set<string>();
  for (const [i, mark] of input.attendance.entries()) {
    const path = `attendance.${i}.workerId`;
    if (!ids.has(mark.workerId)) return err('ESTIMATE_UNKNOWN_WORKER', { path });
    const key = mark.date + mark.workerId;
    if (marks.has(key)) return err('ESTIMATE_DUPLICATE_MARK', { path });
    marks.add(key);
  }
  for (const [i, payment] of input.workerPayments.entries()) {
    if (!ids.has(payment.workerId))
      return err('ESTIMATE_UNKNOWN_WORKER', { path: `workerPayments.${i}.workerId` });
  }
  return ok(true);
}

export function validate(input: LedgerInput) {
  if (input.from && input.to && input.to < input.from)
    return err('ESTIMATE_DATE_RANGE', { path: 'to' });
  const materials = validateMaterials(input);
  if (!materials.ok) return materials;
  for (const [i, row] of input.expenses.entries()) {
    if (
      compare(
        paidOnBill(row, () => true),
        row.amount,
      ) > 0
    )
      return err('ESTIMATE_OVERPAID', { path: `expenses.${i}.paidAmount` });
  }
  return validateWorkers(input);
}

export function throughEnd(input: LedgerInput, date: string) {
  return !input.to || date <= input.to;
}
export function inPeriod(input: LedgerInput, date: string) {
  return throughEnd(input, date) && (!input.from || date >= input.from);
}
function validateMaterials(input: LedgerInput) {
  for (const [i, row] of input.materials.entries()) {
    if (
      row.kind !== 'received' &&
      (row.amount !== undefined ||
        row.paidAmount !== undefined ||
        row.laterPayments ||
        row.laterCredits)
    ) {
      const field = row.amount !== undefined ? 'amount' : 'paidAmount';
      return err('ESTIMATE_RECEIPT_ONLY', { path: `materials.${i}.${field}` });
    }
    const settled = add(
      paidOnBill(row, () => true),
      creditOnBill(row, () => true),
    );
    if (compare(settled, row.amount ?? '0') > 0)
      return err('ESTIMATE_OVERPAID', { path: `materials.${i}.paidAmount` });
  }

  return ok(true);
}
