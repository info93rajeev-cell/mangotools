import { type OpWarning, warning } from '@mangotools/core';
import { add, div, isZero, mul, sub, toFixedString } from '@mangotools/engine-numeric';
import type { LedgerInput, LedgerOutput } from './schema.ts';
import { inPeriod, throughEnd } from './validate.ts';

type Mark = LedgerInput['attendance'][number];
/** An absent day pays no overtime, for callers that ask for it. */
function marksToCount(input: LedgerInput): Mark[] {
  if (!input.ignoreAbsentOvertime) return input.attendance;
  return input.attendance.map((mark) => {
    if (mark.status !== 'absent') return mark;
    const { overtimeHours: _, overtimeRatePerHour: __, ...rest } = mark;
    return rest;
  });
}

function wage(mark: Mark) {
  const base = mark.status === 'absent' ? '0' : mark.dailyWage;
  const day = mark.status === 'half' ? div(base, '2') : base;
  return add(day, mul(mark.overtimeHours ?? '0', mark.overtimeRatePerHour ?? '0'));
}

function newAccount({ id, name }: LedgerInput['workers'][number]) {
  return {
    workerId: id,
    name,
    present: 0,
    half: 0,
    absent: 0,
    overtimeHours: '0',
    earned: '0',
    paid: '0',
    balanceToDate: '0',
  };
}

function display(row: ReturnType<typeof newAccount>) {
  const { name: _, ...counts } = row;
  return {
    ...counts,
    earned: toFixedString(row.earned, 2),
    paid: toFixedString(row.paid, 2),
    balance: toFixedString(sub(row.earned, row.paid), 2),
    balanceToDate: toFixedString(row.balanceToDate, 2),
  };
}

export function labourBook(input: LedgerInput, warnings: OpWarning[]) {
  const accounts = new Map(input.workers.map((w) => [w.id, newAccount(w)]));
  const unpricedOvertime: LedgerOutput['unpricedOvertime'] = [];
  let labour = '0';

  for (const [i, mark] of marksToCount(input).entries()) {
    const row = accounts.get(mark.workerId);
    if (!row || !throughEnd(input, mark.date)) continue;
    const earned = wage(mark);
    row.balanceToDate = add(row.balanceToDate, earned);
    recordMissing(mark, row, i, warnings, unpricedOvertime);
    if (!inPeriod(input, mark.date)) continue;
    row[mark.status]++;
    row.overtimeHours = add(row.overtimeHours, mark.overtimeHours ?? '0');
    row.earned = add(row.earned, earned);
    labour = add(labour, earned);
  }
  const paid = payments(input, accounts);
  return { workers: Array.from(accounts.values(), display), unpricedOvertime, labour, paid };
}
function payments(input: LedgerInput, accounts: Map<string, ReturnType<typeof newAccount>>) {
  let paid = '0';
  for (const payment of input.workerPayments) {
    const row = accounts.get(payment.workerId);
    if (!row || !throughEnd(input, payment.date)) continue;
    row.balanceToDate = sub(row.balanceToDate, payment.amount);
    if (!inPeriod(input, payment.date)) continue;
    row.paid = add(row.paid, payment.amount);
    paid = add(paid, payment.amount);
  }

  return paid;
}
function recordMissing(
  mark: Mark,
  row: ReturnType<typeof newAccount>,
  i: number,
  warnings: OpWarning[],
  unpricedOvertime: LedgerOutput['unpricedOvertime'],
) {
  if (!isZero(mark.overtimeHours ?? '0') && mark.overtimeRatePerHour === undefined) {
    const path = `attendance.${i}.overtimeRatePerHour`;
    warnings.push(warning('ESTIMATE_MISSING_OVERTIME_RATE', { path }));
    unpricedOvertime.push({ path, workerId: row.workerId, name: row.name, date: mark.date });
  }
}
