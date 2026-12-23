import * as runtime from '@mangotools/runtime';
import { createEmptySite, type SiteManagement, siteManagementSchema } from '@mangotools/runtime';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyProject } from '../projectModel.ts';
import { payBill, removeBillPayment } from './billPayments.ts';
import { addTerm } from './contract.ts';
import { decide, payExtra, payStage, promises, propose } from './extraWork.ts';
import {
  addOrUpdateWorker,
  clearWorkerMark,
  overtimeProblem,
  updateWorkerOvertime,
} from './labourActions.ts';
import { plainNumber } from './moneyInput.ts';
import { paymentsCsv } from './paymentsCsv.ts';
import { materialsCsv } from './siteCsvExports.ts';
import { runSiteLedger } from './siteEngineAdapter.ts';
import { realEstimateWorkerHost } from './testEngineHost.ts';

const bill = {
  id: 'm1',
  date: '2026-01-10',
  kind: 'received' as const,
  material: 'cement',
  unit: 'bag',
  quantity: '50',
  amount: '20000',
  paidAmount: '10000',
  supplier: 'Shop',
};
const credit: SiteManagement = { ...createEmptySite('owner'), materials: [bill] };
const part = { id: 'p1', date: '2026-01-20', amount: '10,000', paidVia: 'upi' as const };

async function ledger(site: SiteManagement, range?: { from: string; to: string }) {
  const res = await runSiteLedger(site, range, 'en');
  if (!res.ok) throw new Error(res.errorMessage);
  return res.output;
}

describe('money faults found by the review team', () => {
  beforeEach(() => {
    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(realEstimateWorkerHost());
  });

  it('reads Indian commas and Hindi digits but not a comma used as a point', () => {
    expect(plainNumber('₹1,00,000')).toBe('100000');
    expect(plainNumber('25,00,000.50')).toBe('2500000.50');
    expect(plainNumber('१०००')).toBe('1000');
    expect(plainNumber('1,5')).toBe('1,5');
  });

  it('pays the rest of a bill later without adding to the cost', async () => {
    const paid = payBill(credit, 'materials', 'm1', part);
    expect(await ledger(credit)).toMatchObject({ totalCost: '20000.00', dueToPay: '10000.00' });
    expect(await ledger(paid)).toMatchObject({ totalCost: '20000.00', dueToPay: '0.00' });
    expect(siteManagementSchema.safeParse(paid).success).toBe(true);
    const week = { from: '2026-01-19', to: '2026-01-25' };
    expect(await ledger(paid, week)).toMatchObject({ cashPaid: '10000.00', totalCost: '0.00' });
    expect(removeBillPayment(paid, 'materials', 'm1', 'p1')).toEqual(credit);
  });

  it('refuses a part payment above the balance, before the bill, or twice', () => {
    expect(payBill(credit, 'materials', 'm1', { ...part, amount: '10001' })).toEqual(credit);
    expect(payBill(credit, 'materials', 'm1', { ...part, date: '2026-01-09' })).toEqual(credit);
    const once = payBill(credit, 'materials', 'm1', { ...part, amount: '10' });
    expect(payBill(once, 'materials', 'm1', { ...part, amount: '10' })).toEqual(once);
  });

  it('counts a finished contractor stage as still to pay, and an unfinished one as promised', async () => {
    const stage = {
      id: 's1',
      templateId: 'custom',
      status: 'done' as const,
      progressPercent: 100,
      checksDone: [],
    };
    const term = { id: 't1', name: 'Slab', amountPaise: '7000000', stageIds: ['s1'] };
    const done = addTerm({ ...createEmptySite('owner'), stages: [stage] }, term);
    expect(await ledger(done)).toMatchObject({ dueToPay: '70000.00', contractorLater: '0.00' });
    const open = { ...done, stages: [{ ...stage, status: 'in-progress' as const }] };
    expect(await ledger(open)).toMatchObject({ dueToPay: '0.00', contractorLater: '70000.00' });
  });

  it('never raises the budget for extra work and lets the extra be paid', async () => {
    const plan = {
      builtUpAreaSqFtPerFloor: '1000',
      storeys: 1,
      startDate: '2026-01-01',
      totalBudget: '100000',
    };
    const item = {
      id: 'x1',
      status: 'proposed' as const,
      pricePaise: '2000000',
      extraDays: 1,
      change: 'Balcony',
      why: 'Asked',
      askedBy: 'Owner',
      date: '2026-01-05',
    };
    const asked = propose({ ...createEmptySite('owner'), plan }, item);
    const ok = decide(asked, {
      id: 'x1',
      status: 'approved',
      decidedBy: 'Owner',
      decidedOn: '2026-01-06',
    });
    expect((await ledger(ok)).budgetRemaining).toBe('100000.00');
    const paid = payExtra(ok, 'x1', { id: 'e1', date: '2026-01-08', amount: '20,000' });
    expect(await ledger(paid)).toMatchObject({
      budgetRemaining: '80000.00',
      contractorLater: '0.00',
      cashPaid: '20000.00',
    });
    expect(payExtra(paid, 'x1', { id: 'e2', date: '2026-01-08', amount: '1' })).toBe(paid);
  });

  it('corrects a mistyped wage on past days only when asked', async () => {
    const worker = { id: 'w1', name: 'Ram', trade: 'Mason', dailyWage: '80', active: true };
    const site: SiteManagement = {
      ...createEmptySite('owner'),
      workers: [worker],
      attendance: { '2026-01-05': { w1: { status: 'present', dailyWage: '80' } } },
    };
    const raise = addOrUpdateWorker(site, { ...worker, dailyWage: '800' });
    expect((await ledger(raise)).labour).toBe('80.00');
    const fixed = addOrUpdateWorker(site, { ...worker, dailyWage: '800', fixPastDays: true });
    expect((await ledger(fixed)).labour).toBe('800.00');
    expect(clearWorkerMark(site, '2026-01-05', 'w1').attendance).toEqual({});
  });

  it('refuses overtime it cannot use and never adds a hidden full day', () => {
    const worker = { id: 'w1', name: 'Ram', trade: 'Mason', dailyWage: '800', active: true };
    const site: SiteManagement = { ...createEmptySite('owner'), workers: [worker] };
    expect(updateWorkerOvertime(site, '2026-01-05', worker, '2', '100')).toBe(site);
    const mark = { status: 'present' as const, dailyWage: '800' };
    expect(overtimeProblem(mark, '1,5', '100')).toBe('hours');
    expect(overtimeProblem(mark, '30', '100')).toBe('hours');
    expect(overtimeProblem(mark, '2', '')).toBe('rate');
    expect(overtimeProblem(mark, '२', '१००')).toBeNull();
  });

  it('lists every payment with its proof', () => {
    const site = payBill(credit, 'materials', 'm1', { ...part, reference: 'UTR9' });
    const csv = paymentsCsv({ ...createEmptyProject('p', '2026-01-01T00:00:00.000Z'), site });
    const rows = csv.split('\r\n');
    expect(rows).toHaveLength(3);
    expect(rows[2]).toMatch(/2026-01-20.*10000\.00.*upi.*UTR9/);
  });

  it('takes an approved price cut off what the contractor is owed, on every figure', () => {
    const stage = {
      id: 's1',
      templateId: 'custom',
      status: 'done' as const,
      progressPercent: 100,
      checksDone: [],
    };
    const term = { id: 't1', name: 'Slab', amountPaise: '10000000', stageIds: ['s1'] };
    const extra = (id: string, pricePaise: string) => ({
      id,
      pricePaise,
      status: 'approved' as const,
      extraDays: 0,
      change: id,
      why: id,
      askedBy: 'Owner',
      date: '2026-01-05',
      decidedBy: 'Owner',
      decidedOn: '2026-01-06',
    });
    const site = {
      ...addTerm({ ...createEmptySite('owner'), stages: [stage] }, term),
      extraWork: [extra('up', '5000000'), extra('down', '-1000000')],
    };
    expect(promises(site)).toMatchObject({ due: 10000000n, later: 4000000n, total: 14000000n });
    const day = { date: '2026-01-08', reason: '' };
    const one = payStage(site, 't1', { id: 'a', amount: '100000', ...day });
    expect(promises(one)).toMatchObject({ due: 0n, later: 4000000n });
    expect(payExtra(one, 'up', { id: 'b', amount: '50000', ...day })).toBe(one);
    const all = payExtra(one, 'up', { id: 'b', amount: '40000', ...day });
    expect(promises(all)).toMatchObject({ total: 0n, overpaid: 0n });
    const cutLater = { ...all, extraWork: [...site.extraWork, extra('late', '-500000')] };
    expect(promises(cutLater).overpaid).toBe(500000n);
  });

  it('exports the whole amount paid and what is left', () => {
    const site = payBill(credit, 'materials', 'm1', { ...part, amount: '2500' });
    const csv = materialsCsv({ ...createEmptyProject('p', '2026-01-01T00:00:00.000Z'), site });
    expect(csv).toContain('"12500.00","7500.00"');
  });

  it('takes overtime off with 0', () => {
    const mark = { status: 'present' as const, dailyWage: '800', overtimeHours: '2' };
    const worker = { id: 'w1', name: 'Ram', trade: 'Mason', dailyWage: '800', active: true };
    const site: SiteManagement = {
      ...createEmptySite('owner'),
      workers: [worker],
      attendance: { '2026-01-05': { w1: { ...mark, overtimeRatePerHour: '100' } } },
    };
    const next = updateWorkerOvertime(site, '2026-01-05', worker, '0', '100');
    expect(next.attendance['2026-01-05']?.w1).toEqual({ status: 'present', dailyWage: '800' });
  });
});
