import * as runtime from '@mangotools/runtime';
import { createEmptySite, type SiteManagement, siteManagementSchema } from '@mangotools/runtime';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyProject } from '../projectModel.ts';
import { payBill } from './billPayments.ts';
import {
  expenseDraft,
  looksLikeWage,
  materialDraft,
  sameName,
  saveExpense,
  saveMaterial,
} from './entryEdit.ts';
import { countAsAdvance, otherContractorPayments, promises } from './extraWork.ts';
import { setWorkerAttendanceStatus } from './labourActions.ts';
import { presetFor } from './materialPresets.ts';
import { validateExpenseDraft, validateMaterialDraft } from './materialsMoneyActions.ts';
import { whoIsOwed } from './owed.ts';
import { removeEntry, restorer } from './removeEntry.ts';
import { runSiteLedger } from './siteEngineAdapter.ts';
import { realEstimateWorkerHost } from './testEngineHost.ts';
import { buildWeeklyReportData } from './weeklyReport.ts';

const stage = {
  id: 's1',
  templateId: 'custom',
  status: 'done' as const,
  progressPercent: 100,
  checksDone: [],
};
const agreed: SiteManagement = {
  ...createEmptySite('owner'),
  stages: [stage],
  contractStages: [{ id: 't1', name: 'Slab', amountPaise: '7000000', stageIds: ['s1'] }],
};
const bill = {
  id: 'm1',
  date: '2026-01-10',
  kind: 'received' as const,
  material: 'cement',
  unit: 'bag',
  quantity: '50',
  amount: '20000.50',
  supplier: 'Shop',
};
const credit: SiteManagement = { ...createEmptySite('owner'), materials: [bill] };
const worker = { id: 'w1', name: 'Ramu Kumar', trade: 'Mason', dailyWage: '900', active: true };

const contractorEntry = (site: SiteManagement, extra: object) =>
  saveExpense(
    site,
    { ...expenseDraft(undefined, '2026-01-20'), category: 'contractor', ...extra },
    undefined,
    'en',
  );

async function ledger(site: SiteManagement, range?: { from: string; to: string }) {
  const res = await runSiteLedger(site, range, 'en');
  if (!res.ok) throw new Error(res.errorMessage);
  return res.output;
}

describe('money entries', () => {
  beforeEach(() => {
    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(realEstimateWorkerHost());
  });

  it('asks which stage the contractor money is for, and counts an advance once', async () => {
    expect(contractorEntry(agreed, { amount: '1000' })).toMatchObject({ field: 'target' });
    const saved = contractorEntry(agreed, { amount: '1000.25', target: 'advance' });
    if (!saved.next) throw new Error(saved.error);
    expect(saved.next.expenses[0]).toMatchObject({
      contractorAdvance: true,
      paidAmount: '1000.25',
    });
    expect(promises(saved.next)).toMatchObject({ due: 6899975n, total: 6899975n, overpaid: 0n });
    expect(siteManagementSchema.safeParse(saved.next).success).toBe(true);
    expect(await ledger(saved.next)).toMatchObject({
      totalCost: '1000.25',
      dueToPay: '68999.75',
    });
  });

  it('takes an advance off what is due today, not off a stage that is agreed later', () => {
    const saved = contractorEntry(agreed, { amount: '50000', target: 'advance' });
    if (!saved.next) throw new Error(saved.error);
    const first = saved.next.contractStages?.[0];
    if (!first) throw new Error('no stage');
    const later = { ...first, id: 'later', stageIds: ['s2'], amountPaise: '20000000' };
    const running = { ...stage, id: 's2', status: 'not-started' as const };
    const stages = [stage, running];
    const site = { ...saved.next, stages, contractStages: [first, later] };
    expect(promises(site)).toMatchObject({ due: 2000000n, later: 20000000n, total: 22000000n });
  });

  it('pays a named stage and refuses more than is left', () => {
    const saved = contractorEntry(agreed, { amount: '500', target: 't1' });
    if (!saved.next) throw new Error(saved.error);
    expect(saved.next.expenses[0]).toMatchObject({ contractStageId: 't1' });
    expect(promises(saved.next).total).toBe(6950000n);
    expect(contractorEntry(agreed, { amount: '70001', target: 't1' })).toMatchObject({
      field: 'amount',
    });
  });

  it('turns only a fully paid old contractor expense into an advance', () => {
    const old = {
      id: 'e1',
      date: '2026-01-12',
      category: 'contractor' as const,
      description: 'Cash',
      amount: '5000',
      paidAmount: '4000',
      stageId: '',
    };
    const site = { ...agreed, expenses: [old] };
    expect(promises(site).total).toBe(7000000n);
    expect(otherContractorPayments(site)).toHaveLength(1);
    expect(countAsAdvance(site, 'e1')).toEqual(site);
    const full = countAsAdvance({ ...agreed, expenses: [{ ...old, paidAmount: '5000' }] }, 'e1');
    expect(promises(full).total).toBe(6500000n);
  });

  it('never picks a paid state by itself', () => {
    const draft = materialDraft(undefined, credit, '2026-01-10', 'received');
    const typed = { ...draft, quantity: '1', amount: '100' };
    expect(validateMaterialDraft(typed, 'en')).toMatchObject({ field: 'paid' });
    const expense = { ...expenseDraft(undefined, '2026-01-10'), amount: '100' };
    expect(validateExpenseDraft(expense, 'en')).toMatchObject({ field: 'cat' });
    expect(validateExpenseDraft({ ...expense, category: 'other' }, 'en')).toMatchObject({
      field: 'paid',
    });
  });

  it('edits a bill in place and keeps later payments consistent', () => {
    const paid = payBill(credit, 'materials', 'm1', {
      id: 'p1',
      date: '2026-01-20',
      amount: '15000',
    });
    const old = paid.materials[0];
    if (!old) throw new Error('no bill');
    const draft = materialDraft(old, paid, '2026-01-21', 'received');
    const save = (change: object) => {
      const next = { ...draft, ...change };
      const checked = validateMaterialDraft(next, 'en');
      if (!checked.entry) throw new Error(checked.error);
      return saveMaterial(paid, checked.entry, old, next, 'en');
    };
    expect(save({ amount: '14999' })).toMatchObject({ field: 'amount' });
    expect(save({ date: '2026-01-21' })).toMatchObject({ field: 'date' });
    const edited = save({ amount: '16000', quantity: '40' });
    expect(edited.next?.materials).toEqual([{ ...old, amount: '16000', quantity: '40' }]);
  });

  it('lowers a bill for a return, and delete and undo put both back', async () => {
    const draft = {
      ...materialDraft(undefined, credit, '2026-01-12', 'returned'),
      quantity: '5',
      cutBill: 'm1',
      cutAmount: '2000.50',
    };
    const checked = validateMaterialDraft(draft, 'en');
    if (!checked.entry) throw new Error(checked.error);
    const saved = saveMaterial(credit, checked.entry, undefined, draft, 'en');
    if (!saved.next) throw new Error(saved.error);
    expect(await ledger(saved.next)).toMatchObject({ dueToPay: '18000.00' });
    expect(siteManagementSchema.safeParse(saved.next).success).toBe(true);
    const id = checked.entry.id;
    const removed = removeEntry(saved.next, 'materials', id);
    expect(removed.materials).toEqual(credit.materials);
    expect(restorer(saved.next, 'materials', id)(removed)).toEqual(saved.next);
    const tooMuch = { ...draft, cutAmount: '20001' };
    expect(saveMaterial(credit, checked.entry, undefined, tooMuch, 'en')).toMatchObject({
      field: 'cut',
    });
  });

  it('lists who is still owed', () => {
    expect(whoIsOwed(credit, [], 'en')).toEqual([
      { who: 'shop', key: 'Shop', name: 'Shop', amount: '20000.50' },
    ]);
    expect(whoIsOwed(agreed, [], 'en')).toMatchObject([{ who: 'contractor', amount: '70000.00' }]);
  });

  it('spots a wage written as an expense, and a second worker of the same name', () => {
    expect(looksLikeWage('Ramu ko diya', [worker])).toBe(true);
    expect(looksLikeWage('मज़दूरी', [])).toBe(true);
    expect(looksLikeWage('Mixer hire', [worker])).toBe(false);
    expect(sameName([worker], ' ramu kumar ')).toBe(true);
    expect(sameName([worker], 'Ramu Kumar', 'w1')).toBe(false);
    expect(presetFor('mcb')?.unit).toBe('nos');
    expect(presetFor('granite')).toBeUndefined();
  });

  it('pays no overtime for an absent day', async () => {
    const day = '2026-01-12';
    const mark = {
      status: 'present' as const,
      dailyWage: '900',
      overtimeHours: '2',
      overtimeRatePerHour: '100',
    };
    const before = { ...createEmptySite('owner'), workers: [worker], attendance: {} };
    const present = { ...before, attendance: { [day]: { w1: mark } } };
    const absent = setWorkerAttendanceStatus(present, day, worker, 'absent');
    expect(absent.attendance[day]?.w1).toEqual({ status: 'absent', dailyWage: '900' });
    const oldRecord = {
      ...present,
      attendance: { [day]: { w1: { ...mark, status: 'absent' as const } } },
    };
    expect(await ledger(oldRecord)).toMatchObject({ totalCost: '0.00' });
  });

  it('puts ledger money in the weekly report, including a later part payment', async () => {
    const paid = payBill(credit, 'materials', 'm1', {
      id: 'p1',
      date: '2026-01-20',
      amount: '500.50',
    });
    const week = { from: '2026-01-19', to: '2026-01-25' };
    const report = buildWeeklyReportData({
      project: { ...createEmptyProject('p', '2026-01-01'), site: paid },
      weekStart: week.from,
      includeMoney: true,
      schedule: null,
      ledger: await ledger(paid),
      weekLedger: await ledger(paid, week),
      lang: 'en',
    });
    expect(report.moneyPaidText).toContain('500.50');
    expect(report.moneyDueText).toContain('19,500');
  });

  it('keeps the new fields through a backup', () => {
    const site: SiteManagement = {
      ...credit,
      materials: [{ ...bill, cuts: [{ id: 'r1', date: '2026-01-12', amount: '10' }] }],
      expenses: [
        {
          id: 'a1',
          date: '2026-01-12',
          category: 'contractor',
          description: 'Advance',
          amount: '100',
          paidAmount: '100',
          contractorAdvance: true,
        },
      ],
      choices: [{ id: 'c1', kind: 'fans', chosen: false, decideBy: '2026-02-01' }],
    };
    const project = { ...createEmptyProject('p', '2026-01-01'), site };
    const restored = runtime.importProject(runtime.exportProject(project));
    expect(restored.status).toBe('success');
    if (restored.status === 'success') expect(restored.project.site).toMatchObject(site);
  });
});
