import { createTestContext, executeOperation } from '@mangotools/core';
import { expect, it } from 'vitest';
import { siteLedger } from './operation.ts';

const date = '2026-01-02';
const mark = { workerId: 'w', date, dailyWage: '10.01', status: 'half' };
const bill = { id: 'b', date, category: 'equipment', description: 'hire', amount: '50' };
const bag = { id: 'c', date, material: 'cement', unit: 'bag', quantity: '2', kind: 'received' };
const worker = { id: 'w', name: 'Meera', dailyWage: '999', trade: '', active: false };
function run(changes: Record<string, unknown>) {
  return executeOperation(
    siteLedger,
    {
      workers: [worker],
      attendance: [],
      workerPayments: [],
      materials: [],
      expenses: [],
      ...changes,
    },
    {},
    createTestContext(),
  );
}
it('applies inclusive bounds and carries earlier stock and wages through the end only', async () => {
  const before = '2026-01-01';
  const after = '2026-01-03';
  const result = await run({
    from: date,
    to: date,
    attendance: [{ ...mark, date: before }, mark, { ...mark, date: after }],
    workerPayments: [{ id: 'p', date: before, workerId: 'w', kind: 'advance', amount: '3' }],
    materials: [
      { ...bag, date: before, amount: '80' },
      { ...bag, id: 'r', kind: 'returned', quantity: '0.75' },
      { ...bag, id: 'f', date: after },
    ],
    expenses: [bill, { ...bill, id: 'later', date: after }],
  });
  expect(result).toMatchObject({
    ok: true,
    warnings: [],
    value: {
      labour: '5.01',
      material: '0.00',
      expense: '50.00',
      totalCost: '55.01',
      cashPaid: '0.00',
      payable: '55.01',
      workers: [{ half: 1, balance: '5.01', balanceToDate: '7.01' }],
      stock: [{ received: '0', returned: '0.75', inHand: '1.25' }],
    },
  });
});

it('uses saved wages and sums unrounded half-days and overtime before rounding', async () => {
  expect(
    await run({
      attendance: [
        mark,
        { ...mark, date: '2026-01-03', overtimeHours: '0.5', overtimeRatePerHour: '5.01' },
      ],
    }),
  ).toMatchObject({
    ok: true,
    warnings: [],
    value: { labour: '12.52', workers: [{ earned: '12.52', half: 2 }] },
  });
});

it('supplies name and date by warning path without adding personal details to diagnostics', async () => {
  const path = 'attendance.0.overtimeRatePerHour';
  const result = await run({ attendance: [{ ...mark, overtimeHours: '2' }] });
  expect(result).toMatchObject({
    ok: true,
    warnings: [{ code: 'ESTIMATE_MISSING_OVERTIME_RATE', path }],
    value: { labour: '5.01', unpricedOvertime: [{ workerId: 'w', name: 'Meera', date, path }] },
  });
  if (result.ok) expect(JSON.stringify(result.warnings)).not.toContain(worker.name);
});

it('groups by unit and reports missing bills, negative stock and zero budget', async () => {
  const result = await run({
    materials: [bag, { ...bag, unit: 'kg', id: 'u', kind: 'used' }],
    expenses: [bill],
    totalBudget: '0',
  });
  expect(result).toMatchObject({
    ok: true,
    warnings: [
      { code: 'ESTIMATE_MISSING_BILL', path: 'materials.0.amount' },
      { code: 'ESTIMATE_NEGATIVE_STOCK', path: 'materials.1.quantity' },
      { code: 'ESTIMATE_OVER_BUDGET', path: 'totalBudget' },
    ],
    value: {
      budgetRemaining: '-50.00',
      budgetUsedPercent: null,
      material: '0.00',
      stock: [{ inHand: '2' }, { inHand: '-2' }],
    },
  });
});

it('keeps unpaid receipts payable and supports more than 100 percent', async () => {
  expect(await run({ materials: [{ ...bag, amount: '12.50' }], totalBudget: '10' })).toMatchObject({
    ok: true,
    warnings: [{ code: 'ESTIMATE_OVER_BUDGET' }],
    value: {
      payable: '12.50',
      cashPaid: '0.00',
      budgetRemaining: '-2.50',
      budgetUsedPercent: '125.00',
    },
  });
});

it.each([
  [{ expenses: [{ ...bill, paidAmount: '51' }] }, 'expenses.0.paidAmount'],
  [{ materials: [{ ...bag, amount: '5', paidAmount: '5.01' }] }, 'materials.0.paidAmount'],
  [{ materials: [{ ...bag, kind: 'used', amount: '1' }] }, 'materials.0.amount'],
  [{ attendance: [{ ...mark, date: '2026-02-29' }] }, 'attendance.0.date'],
  [{ attendance: [mark, mark] }, 'attendance.1.workerId'],
  [{ workers: [], attendance: [mark] }, 'attendance.0.workerId'],
  [{ attendance: [{ ...mark, dailyWage: '-3' }] }, 'attendance.0.dailyWage'],
  [{ from: date, to: '2026-01-01' }, 'to'],
] as const)('rejects invalid rows at their field path %o', async (input, path) => {
  expect(await run(input)).toMatchObject({ ok: false, error: { path } });
});

it('never lets one worker advance reduce what is owed to suppliers or other workers', async () => {
  const other = { ...worker, id: 'x', name: 'Ram' };
  const changes = {
    workers: [worker, other],
    attendance: [
      { ...mark, status: 'present', dailyWage: '900' },
      { ...mark, workerId: 'x', status: 'present', dailyWage: '400' },
    ],
    workerPayments: [{ id: 'p', date, workerId: 'w', kind: 'advance', amount: '1500' }],
    materials: [{ ...bag, amount: '5000', paidAmount: '3000' }],
    expenses: [{ ...bill, amount: '2000', paidAmount: '1000' }],
  };
  expect(await run(changes)).toMatchObject({
    ok: true,
    value: { payable: '2800.00', dueToPay: '3400.00', workerAdvance: '600.00' },
  });
  // Dues are a position at the end date, so a later start date does not hide them.
  expect(await run({ ...changes, from: '2026-01-03', to: '2026-01-03' })).toMatchObject({
    ok: true,
    value: { payable: '0.00', dueToPay: '3400.00', workerAdvance: '600.00' },
  });
  expect(await run({ ...changes, to: '2026-01-01' })).toMatchObject({
    ok: true,
    value: { dueToPay: '0.00', workerAdvance: '0.00' },
  });
});

it('pays no overtime on an absent day only when asked', async () => {
  const attendance = [
    { ...mark, status: 'absent', overtimeHours: '2', overtimeRatePerHour: '150' },
  ];
  expect(await run({ attendance })).toMatchObject({ value: { labour: '300.00' } });
  expect(await run({ attendance, ignoreAbsentOvertime: true })).toMatchObject({
    value: { labour: '0.00', workers: [{ overtimeHours: '0', earned: '0.00' }] },
  });
});

it('takes returned goods off the cost and the due, on the day of the return', async () => {
  const credit = { date: '2026-01-09', amount: '1900.50' };
  const materials = [{ ...bag, amount: '38000', paidAmount: '100', laterCredits: [credit] }];
  expect(await run({ materials })).toMatchObject({
    value: { material: '36099.50', dueToPay: '35999.50', cashPaid: '100.00' },
  });
  expect(await run({ materials, from: credit.date, to: credit.date })).toMatchObject({
    value: { material: '-1900.50' },
  });
  expect(await run({ materials, to: date })).toMatchObject({
    value: { material: '38000.00', dueToPay: '37900.00' },
  });
});

it('refuses a cut and payments above the bill', async () => {
  const laterCredits = [{ date, amount: '60' }];
  const materials = [{ ...bag, amount: '100', paidAmount: '50', laterCredits }];
  expect(await run({ materials })).toMatchObject({ ok: false });
});
