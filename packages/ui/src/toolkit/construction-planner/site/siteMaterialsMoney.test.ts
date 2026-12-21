import * as runtime from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../../generated/engine-loaders.ts';
import { createEmptyProject } from '../projectModel.ts';
import {
  addMaterialMovement,
  addSiteExpense,
  validateExpenseDraft,
  validateMaterialDraft,
} from './materialsMoneyActions.ts';
import { attendanceCsv, expensesCsv, materialsCsv } from './siteCsvExports.ts';
import { runHomePlan, runSiteLedger } from './siteEngineAdapter.ts';

function realEstimateWorkerHost(): runtime.WorkerHost {
  const handle = runtime.createRequestHandler(engineLoaders, (signal) =>
    runtime.createBrowserContext({ signal }),
  );
  let nextId = 1;
  return {
    async run(operationId, input, params) {
      const response = await handle({ id: nextId++, type: 'run', operationId, input, params });
      if (!response?.ok) {
        return {
          ok: false,
          error: response?.error ?? {
            code: 'INTERNAL_ERROR',
            messageKey: 'errors.INTERNAL_ERROR',
          },
        };
      }
      return { ok: true, value: response.value, warnings: response.warnings };
    },
    dispose() {},
  };
}

describe('CP-8 materials, money, home.plan engine and CSV exports', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates material bills and expense paidAmount constraints', () => {
    const overpaid = validateMaterialDraft(
      {
        date: '2027-01-04',
        kind: 'received',
        material: 'cement',
        unit: 'bag',
        quantity: '10',
        amount: '1000',
        paidAmount: '1200',
        supplier: '',
        stageId: '',
        note: '',
      },
      'en',
    );
    expect(overpaid.error).toContain('exceed');

    const paidNoBill = validateMaterialDraft(
      {
        date: '2027-01-04',
        kind: 'received',
        material: 'cement',
        unit: 'bag',
        quantity: '10',
        amount: '',
        paidAmount: '500',
        supplier: '',
        stageId: '',
        note: '',
      },
      'hi',
    );
    expect(paidNoBill.error).toContain('कुल बिल');

    const badExp = validateExpenseDraft(
      {
        date: '2027-01-05',
        category: 'equipment',
        description: 'Mixer',
        amount: '3000',
        paidAmount: '4000',
        stageId: '',
      },
      'en',
    );
    expect(badExp.error).toContain('exceed');
  });

  it('computes real stock, cost totals, and home-plan ranges with optional rates', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockImplementation(realEstimateWorkerHost);

    let site = {
      ...createEmptySite('owner'),
      plan: {
        builtUpAreaSqFtPerFloor: '1000',
        storeys: 2,
        startDate: '2027-01-04',
        totalBudget: '2500000',
      },
    };
    const rec = validateMaterialDraft(
      {
        date: '2027-01-04',
        kind: 'received',
        material: 'cement',
        unit: 'bag',
        quantity: '50',
        amount: '20400.50',
        paidAmount: '10000',
        supplier: 'Gupta Traders',
        stageId: '',
        note: '',
      },
      'en',
    ).entry;
    const used = validateMaterialDraft(
      {
        date: '2027-01-05',
        kind: 'used',
        material: 'cement',
        unit: 'bag',
        quantity: '18',
        amount: '',
        paidAmount: '',
        supplier: '',
        stageId: '',
        note: '',
      },
      'en',
    ).entry;
    const exp = validateExpenseDraft(
      {
        date: '2027-01-05',
        category: 'transport',
        description: 'Truck hire',
        amount: '1500',
        paidAmount: '1500',
        stageId: '',
      },
      'en',
    ).entry;
    if (!rec || !used || !exp) throw new Error('Expected valid entries');
    site = addMaterialMovement(site, rec);
    site = addMaterialMovement(site, used);
    site = addSiteExpense(site, exp);

    const ledgerRes = await runSiteLedger(site, undefined, 'en');
    expect(ledgerRes.ok).toBe(true);
    if (ledgerRes.ok) {
      expect(ledgerRes.output.stock[0]?.inHand).toBe('32');
      expect(ledgerRes.output.material).toBe('20400.50');
      expect(ledgerRes.output.expense).toBe('1500.00');
      expect(ledgerRes.output.totalCost).toBe('21900.50');
      expect(ledgerRes.output.cashPaid).toBe('11500.00');
      expect(ledgerRes.output.payable).toBe('10400.50');
    }

    const planRes = await runHomePlan(
      {
        builtUpAreaSqFtPerFloor: '1000',
        storeys: 2,
        totalBudget: '2500000',
        rates: { cement: '380', steel: '' },
      },
      'en',
    );
    expect(planRes.ok).toBe(true);
    if (planRes.ok) {
      expect(planRes.output.totalAreaSqFt).toBe('2000');
      expect(planRes.output.ranges.cement.low).toBe('700');
      expect(planRes.output.ranges.cement.high).toBe('1000');
      expect(planRes.output.ranges.cement.cost).toEqual({ low: '266000.00', high: '380000.00' });
      expect(planRes.output.ranges.steel.cost).toBeUndefined();
      expect(planRes.output.budgetByPhase?.foundation).toBe('375000.00');
      expect(planRes.output.warnings).toContain('errors.ESTIMATE_BUDGET_TALK_ONLY');
    }
  });

  it('exports formula-safe CSVs using shared csvCell escaping', () => {
    const project = {
      ...createEmptyProject('p-csv', '2027-01-01T00:00:00.000Z'),
      name: '=InjectedName',
      site: {
        ...createEmptySite('owner'),
        workers: [{ id: 'w1', name: 'Ram', trade: 'Mason', dailyWage: '900', active: true }],
        attendance: { '2027-01-04': { w1: { status: 'present' as const, dailyWage: '900' } } },
        materials: [
          {
            id: 'm1',
            date: '2027-01-04',
            kind: 'received' as const,
            material: '+steel',
            quantity: '100',
            unit: 'kg',
            note: '@vendor',
          },
        ],
        expenses: [
          {
            id: 'e1',
            date: '2027-01-05',
            category: 'other' as const,
            description: '-fee',
            amount: '500',
          },
        ],
      },
    };
    const att = attendanceCsv(project);
    const mat = materialsCsv(project);
    const exp = expensesCsv(project);
    expect(att).toContain('"\'=InjectedName"');
    expect(mat).toContain('"\'+steel"');
    expect(mat).toContain('"\'@vendor"');
    expect(exp).toContain('"\'-fee"');
  });
});
