import type { SiteManagement } from '@mangotools/runtime';
import {
  formatDecimalTrimmed,
  formatPaiseFromScaled4,
  mulScaled4,
  toScaled4,
} from './siteDecimal.ts';
import type { LedgerDateRange } from './siteEngineAdapter.ts';
import type {
  SiteLedgerOutput,
  SiteLedgerStockItem,
  SiteLedgerUnpricedOvertime,
  SiteLedgerWorkerSummary,
} from './siteEngineFixture.ts';

interface MutableWorkerAcc {
  workerId: string;
  name: string;
  present: number;
  half: number;
  absent: number;
  overtimeScaled: bigint;
  earnedScaled: bigint;
  paidScaled: bigint;
  balanceToDateScaled: bigint;
}

function inDateRange(date: string, range?: LedgerDateRange): boolean {
  if (range?.to && date > range.to) return false;
  if (range?.from && date < range.from) return false;
  return true;
}

function throughEndDate(date: string, range?: LedgerDateRange): boolean {
  return !range?.to || date <= range.to;
}

function markEarnedScaled(mark: SiteManagement['attendance'][string][string]): bigint {
  const base = mark.status === 'absent' ? 0n : toScaled4(mark.dailyWage);
  const day = mark.status === 'half' ? base / 2n : base;
  const ot =
    mark.overtimeHours && mark.overtimeRatePerHour
      ? mulScaled4(mark.overtimeHours, mark.overtimeRatePerHour)
      : 0n;
  return day + ot;
}

function applyMarkToAccount(
  acc: MutableWorkerAcc,
  date: string,
  mark: SiteManagement['attendance'][string][string],
  inPeriod: boolean,
  unpricedOvertime: SiteLedgerUnpricedOvertime[],
  warnings: string[],
): bigint {
  const earned = markEarnedScaled(mark);
  acc.balanceToDateScaled += earned;
  const hasMissingRate =
    Boolean(mark.overtimeHours) &&
    toScaled4(mark.overtimeHours ?? '0') > 0n &&
    !mark.overtimeRatePerHour;
  if (hasMissingRate) {
    unpricedOvertime.push({ workerId: acc.workerId, name: acc.name, date, path: 'attendance' });
    warnings.push('ESTIMATE_MISSING_OVERTIME_RATE');
  }
  if (!inPeriod) return 0n;
  acc[mark.status] += 1;
  acc.overtimeScaled += mark.overtimeHours ? toScaled4(mark.overtimeHours) : 0n;
  acc.earnedScaled += earned;
  return earned;
}

function accumulateWorkers(
  site: SiteManagement,
  range: LedgerDateRange | undefined,
  warnings: string[],
) {
  const accounts = new Map<string, MutableWorkerAcc>(
    site.workers.map((w) => [
      w.id,
      {
        workerId: w.id,
        name: w.name,
        present: 0,
        half: 0,
        absent: 0,
        overtimeScaled: 0n,
        earnedScaled: 0n,
        paidScaled: 0n,
        balanceToDateScaled: 0n,
      },
    ]),
  );
  const unpricedOvertime: SiteLedgerUnpricedOvertime[] = [];
  let labourScaled = 0n;

  for (const [date, byWorker] of Object.entries(site.attendance)) {
    if (!throughEndDate(date, range)) continue;
    const inPeriod = inDateRange(date, range);
    for (const [workerId, mark] of Object.entries(byWorker)) {
      const acc = accounts.get(workerId);
      if (acc) {
        labourScaled += applyMarkToAccount(acc, date, mark, inPeriod, unpricedOvertime, warnings);
      }
    }
  }
  return { accounts, unpricedOvertime, labourScaled };
}

function accumulatePayments(
  site: SiteManagement,
  accounts: Map<string, MutableWorkerAcc>,
  range?: LedgerDateRange,
): bigint {
  let cashPaidWorkers = 0n;
  for (const pay of site.workerPayments) {
    if (!throughEndDate(pay.date, range)) continue;
    const acc = accounts.get(pay.workerId);
    if (!acc) continue;
    const amt = toScaled4(pay.amount);
    acc.balanceToDateScaled -= amt;
    if (!inDateRange(pay.date, range)) continue;
    acc.paidScaled += amt;
    cashPaidWorkers += amt;
  }
  return cashPaidWorkers;
}

interface StockAcc {
  material: string;
  unit: string;
  received: bigint;
  used: bigint;
  returned: bigint;
  wasted: bigint;
}

function sumMaterials(
  materials: SiteManagement['materials'],
  range: LedgerDateRange | undefined,
  warnings: string[],
) {
  const stockMap = new Map<string, StockAcc>();
  let materialScaled = 0n;
  let materialPaidScaled = 0n;
  for (const m of materials) {
    const key = `${m.material.trim().toLowerCase()}::${m.unit.trim().toLowerCase()}`;
    const entry = stockMap.get(key) ?? {
      material: m.material,
      unit: m.unit,
      received: 0n,
      used: 0n,
      returned: 0n,
      wasted: 0n,
    };
    if (throughEndDate(m.date, range)) entry[m.kind] += toScaled4(m.quantity);
    stockMap.set(key, entry);
    if (inDateRange(m.date, range) && m.kind === 'received') {
      if (m.amount) materialScaled += toScaled4(m.amount);
      else warnings.push('ESTIMATE_MISSING_MATERIAL_AMOUNT');
      if (m.paidAmount) materialPaidScaled += toScaled4(m.paidAmount);
    }
  }
  return { stockMap, materialScaled, materialPaidScaled };
}

function sumExpenses(expenses: SiteManagement['expenses'], range?: LedgerDateRange) {
  let expenseScaled = 0n;
  let expensePaidScaled = 0n;
  for (const exp of expenses) {
    if (!inDateRange(exp.date, range)) continue;
    expenseScaled += toScaled4(exp.amount);
    if (exp.paidAmount) expensePaidScaled += toScaled4(exp.paidAmount);
  }
  return { expenseScaled, expensePaidScaled };
}

function accumulateMaterialsAndExpenses(
  site: SiteManagement,
  range: LedgerDateRange | undefined,
  warnings: string[],
) {
  const { stockMap, materialScaled, materialPaidScaled } = sumMaterials(
    site.materials,
    range,
    warnings,
  );
  const { expenseScaled, expensePaidScaled } = sumExpenses(site.expenses, range);
  const stock: SiteLedgerStockItem[] = Array.from(stockMap.values()).map((s) => {
    const inHand = s.received - s.used - s.returned - s.wasted;
    if (inHand < 0n) warnings.push('ESTIMATE_NEGATIVE_STOCK');
    return {
      material: s.material,
      unit: s.unit,
      received: formatDecimalTrimmed(s.received),
      used: formatDecimalTrimmed(s.used),
      returned: formatDecimalTrimmed(s.returned),
      wasted: formatDecimalTrimmed(s.wasted),
      inHand: formatDecimalTrimmed(inHand),
    };
  });
  return { stock, materialScaled, materialPaidScaled, expenseScaled, expensePaidScaled };
}

function toBudgetFields(
  budgetStr: string | undefined,
  totalCostScaled: bigint,
  warnings: string[],
) {
  if (!budgetStr) return { budgetRemaining: null, budgetUsedPercent: null };
  const budgetScaled = toScaled4(budgetStr);
  const remaining = budgetScaled - totalCostScaled;
  if (remaining < 0n) warnings.push('ESTIMATE_OVER_BUDGET');
  let usedPct = '0.00';
  if (budgetScaled > 0n) {
    const pctScaled = (totalCostScaled * 100n * 10_000n + budgetScaled / 2n) / budgetScaled;
    usedPct = formatPaiseFromScaled4(pctScaled);
  }
  return { budgetRemaining: formatPaiseFromScaled4(remaining), budgetUsedPercent: usedPct };
}

export function computeLedgerFixture(
  site: SiteManagement,
  range?: LedgerDateRange,
): SiteLedgerOutput {
  const warnings: string[] = [];
  const { accounts, unpricedOvertime, labourScaled } = accumulateWorkers(site, range, warnings);
  const workerPaidScaled = accumulatePayments(site, accounts, range);
  const goods = accumulateMaterialsAndExpenses(site, range, warnings);
  const totalCostScaled = labourScaled + goods.materialScaled + goods.expenseScaled;
  const cashPaidScaled = workerPaidScaled + goods.materialPaidScaled + goods.expensePaidScaled;
  const workers: SiteLedgerWorkerSummary[] = Array.from(accounts.values()).map((acc) => ({
    workerId: acc.workerId,
    present: acc.present,
    half: acc.half,
    absent: acc.absent,
    overtimeHours: formatDecimalTrimmed(acc.overtimeScaled),
    earned: formatPaiseFromScaled4(acc.earnedScaled),
    paid: formatPaiseFromScaled4(acc.paidScaled),
    balance: formatPaiseFromScaled4(acc.earnedScaled - acc.paidScaled),
    balanceToDate: formatPaiseFromScaled4(acc.balanceToDateScaled),
  }));

  return {
    workers,
    stock: goods.stock,
    unpricedOvertime,
    labour: formatPaiseFromScaled4(labourScaled),
    material: formatPaiseFromScaled4(goods.materialScaled),
    expense: formatPaiseFromScaled4(goods.expenseScaled),
    totalCost: formatPaiseFromScaled4(totalCostScaled),
    cashPaid: formatPaiseFromScaled4(cashPaidScaled),
    payable: formatPaiseFromScaled4(totalCostScaled - cashPaidScaled),
    ...toBudgetFields(site.plan?.totalBudget, totalCostScaled, warnings),
    warnings: Array.from(new Set(warnings)),
  };
}
