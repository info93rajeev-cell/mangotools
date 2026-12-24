import * as runtime from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { engineLoaders } from '../../../../../../generated/engine-loaders.ts';
import {
  addOrUpdateWorker,
  markAllUnmarkedPresent,
  removeOrDeactivateWorker,
  setWorkerAttendanceStatus,
  weekBoundsForDate,
} from './labourActions.ts';
import { formatWorkerBalanceLabel } from './SitePaymentsPanel.tsx';
import { runSiteLedger } from './siteEngineAdapter.ts';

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

describe('CP-7 labour actions and real ledger engine contract', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('matches the worked Ram and Sita ledger example and formats directional balances', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockImplementation(realEstimateWorkerHost);
    const base = {
      ...createEmptySite('owner'),
      plan: {
        builtUpAreaSqFtPerFloor: '1000',
        storeys: 2,
        startDate: '2027-01-04',
        totalBudget: '100000',
      },
      workers: [
        { id: 'ram', name: 'Ram', trade: 'Mason', dailyWage: '900', active: true },
        { id: 'sita', name: 'Sita', trade: 'Helper', dailyWage: '600', active: true },
      ],
      attendance: {
        '2027-01-04': {
          ram: { status: 'present' as const, dailyWage: '900' },
          sita: { status: 'present' as const, dailyWage: '600' },
        },
        '2027-01-05': {
          ram: { status: 'half' as const, dailyWage: '900' },
          sita: { status: 'absent' as const, dailyWage: '600' },
        },
        '2027-01-06': {
          ram: {
            status: 'present' as const,
            dailyWage: '900',
            overtimeHours: '2',
            overtimeRatePerHour: '150',
          },
        },
      },
      workerPayments: [
        { id: 'p1', workerId: 'ram', date: '2027-01-05', amount: '1000', kind: 'wage' as const },
        { id: 'p2', workerId: 'ram', date: '2027-01-06', amount: '2000', kind: 'advance' as const },
      ],
      materials: [
        {
          id: 'm1',
          date: '2027-01-04',
          material: 'cement',
          unit: 'bag',
          kind: 'received' as const,
          quantity: '50',
          amount: '20400.50',
          paidAmount: '10000',
        },
        {
          id: 'm2',
          date: '2027-01-05',
          material: 'cement',
          unit: 'bag',
          kind: 'used' as const,
          quantity: '18',
        },
        {
          id: 'm3',
          date: '2027-01-06',
          material: 'cement',
          unit: 'bag',
          kind: 'wasted' as const,
          quantity: '1',
        },
      ],
      expenses: [
        {
          id: 'e1',
          date: '2027-01-05',
          category: 'equipment' as const,
          description: 'Mixer',
          amount: '3500',
          paidAmount: '3500',
        },
      ],
    };

    const res = await runSiteLedger(base, undefined, 'en');
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const ledger = res.output;
    expect(ledger.labour).toBe('3150.00');
    const ram = ledger.workers.find((w) => w.workerId === 'ram');
    const sita = ledger.workers.find((w) => w.workerId === 'sita');
    expect(ram?.earned).toBe('2550.00');
    expect(ram?.balance).toBe('-450.00');
    expect(sita?.balance).toBe('600.00');
    expect(formatWorkerBalanceLabel('-450.00', 'hi')).toBe('एडवांस बाकी: ₹450');
    expect(formatWorkerBalanceLabel('600.00', 'hi')).toBe('देना है: ₹600');
    expect(ledger.stock[0]?.inHand).toBe('31');
    expect(ledger.totalCost).toBe('27050.50');
    expect(ledger.payable).toBe('10550.50');
    expect(ledger.budgetRemaining).toBe('72949.50');
    expect(ledger.budgetUsedPercent).toBe('27.05');
  });

  it('fills only unmarked active workers on mark-all, copies dailyWage, and deactivates workers with records', () => {
    let site = createEmptySite('owner');
    site = addOrUpdateWorker(site, { name: 'Raju', trade: 'Mason', dailyWage: '900' });
    site = addOrUpdateWorker(site, { name: 'Mohan', trade: 'Helper', dailyWage: '600' });
    const [raju, mohan] = site.workers;
    if (!raju || !mohan) throw new Error('Expected two workers');

    site = setWorkerAttendanceStatus(site, '2027-01-04', mohan, 'half');
    site = markAllUnmarkedPresent(site, '2027-01-04');
    expect(site.attendance['2027-01-04']?.[mohan.id]?.status).toBe('half');
    expect(site.attendance['2027-01-04']?.[raju.id]).toEqual({
      status: 'present',
      dailyWage: '900',
    });

    // Editing wage later does not overwrite past day mark
    site = addOrUpdateWorker(site, {
      id: raju.id,
      name: 'Raju',
      trade: 'Mason',
      dailyWage: '1100',
    });
    expect(site.attendance['2027-01-04']?.[raju.id]?.dailyWage).toBe('900');

    // Removing worker with records deactivates cleanly
    site = removeOrDeactivateWorker(site, mohan.id);
    expect(site.workers.find((w) => w.id === mohan.id)?.active).toBe(false);
    expect(weekBoundsForDate('2027-01-06')).toEqual({ from: '2027-01-04', to: '2027-01-10' });
  });
});
