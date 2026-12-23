import { defineOperation, type OpWarning, ok, type WorkingStep, warning } from '@mangotools/core';
import { add, compare, div, isZero, mul, sub, toFixedString } from '@mangotools/engine-numeric';
import { z } from 'zod';
import { paidOnBill } from './bills.ts';
import { openDues } from './dues.ts';
import { labourBook } from './labour.ts';
import { type LedgerInput, ledgerInput, ledgerOutput } from './schema.ts';
import { materialBook } from './stock.ts';
import { inPeriod, validate } from './validate.ts';

function budget(amount: string | undefined, cost: string, warnings: OpWarning[]) {
  if (amount === undefined) return { budgetRemaining: null, budgetUsedPercent: null };
  if (compare(cost, amount) > 0)
    warnings.push(warning('ESTIMATE_OVER_BUDGET', { path: 'totalBudget' }));
  return {
    budgetRemaining: toFixedString(sub(amount, cost), 2),
    budgetUsedPercent: isZero(amount) ? null : toFixedString(div(mul(cost, '100'), amount), 2),
  };
}

function calculate(input: LedgerInput) {
  const valid = validate(input);
  if (!valid.ok) return valid;
  const warnings: OpWarning[] = [];
  const people = labourBook(input, warnings);
  const goods = materialBook(input, warnings);
  let bills = '0';
  let cash = add(people.paid, goods.paid);
  for (const row of input.expenses) {
    cash = add(
      cash,
      paidOnBill(row, (day) => inPeriod(input, day)),
    );
    if (inPeriod(input, row.date)) bills = add(bills, row.amount);
  }
  const labour = toFixedString(people.labour, 2);
  const material = toFixedString(goods.material, 2);
  const expense = toFixedString(bills, 2);
  const cost = add(add(people.labour, goods.material), bills);
  const totalCost = toFixedString(cost, 2);
  const cashPaid = toFixedString(cash, 2);
  const payable = toFixedString(sub(cost, cash), 2);
  const dues = openDues(input, people.workers);
  const working: WorkingStep[] = [
    {
      ref: 'totalCost',
      formulaKey: 'siteLedger.cost',
      variables: { labour, material, expense },
      result: totalCost,
    },
    {
      ref: 'payable',
      formulaKey: 'siteLedger.payable',
      variables: { totalCost, cashPaid },
      result: payable,
    },
    {
      ref: 'dueToPay',
      formulaKey: 'siteLedger.dueToPay',
      variables: { workerAdvance: dues.workerAdvance },
      result: dues.dueToPay,
    },
  ];
  return ok(
    {
      workers: people.workers,
      unpricedOvertime: people.unpricedOvertime,
      stock: goods.stock,
      labour,
      material,
      expense,
      totalCost,
      cashPaid,
      payable,
      ...dues,
      ...budget(input.totalBudget, totalCost, warnings),
      working,
    },
    warnings,
  );
}

export const siteLedger = defineOperation({
  id: 'estimate.site.ledger',
  major: 1,
  title: 'Site ledger',
  summary: 'Calculate labour, material stock, expenses, payments and budget use for a date range.',
  input: ledgerInput,
  params: z.strictObject({}),
  output: ledgerOutput,
  errors: [
    'ESTIMATE_UNKNOWN_WORKER',
    'ESTIMATE_DUPLICATE_ID',
    'ESTIMATE_DUPLICATE_MARK',
    'ESTIMATE_DATE_RANGE',
    'ESTIMATE_RECEIPT_ONLY',
    'ESTIMATE_OVERPAID',
  ],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: calculate,
});
