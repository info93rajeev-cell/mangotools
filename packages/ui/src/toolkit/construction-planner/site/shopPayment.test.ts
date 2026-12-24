import * as runtime from '@mangotools/runtime';
import { createEmptySite, type SiteManagement, siteManagementSchema } from '@mangotools/runtime';
import { describe, expect, it, vi } from 'vitest';
import { createEmptyProject } from '../projectModel.ts';
import { shopBills } from './owed.ts';
import { paymentsCsv } from './paymentsCsv.ts';
import { payShop, splitShop } from './shopPayment.ts';
import { runSiteLedger } from './siteEngineAdapter.ts';
import { todaySteps } from './TodaySteps.tsx';
import { realEstimateWorkerHost } from './testEngineHost.ts';

const date = '2026-01-20';
const part = { id: 'p', amount: '9.99', date, paidVia: 'upi' as const };
const bill = {
  date: '2026-01-10',
  kind: 'received' as const,
  material: 'cement',
  unit: 'bag',
  quantity: '1',
  amount: '10',
  paidAmount: '0.02',
  supplier: 'Shop',
};
const credit: SiteManagement = {
  ...createEmptySite('owner'),
  materials: [
    { ...bill, id: 'new', date: '2026-01-15' },
    { ...bill, id: 'z' },
    { ...bill, id: 'a' },
    { ...bill, id: 'other', supplier: 'Another' },
  ],
};
function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected valid test payment or shop');
  return value;
}
const shop = required(shopBills(credit)[0]);
describe('shop payments (#538)', () => {
  it('takes paise oldest first and keeps entry order for equal dates', () => {
    expect(splitShop(shop, 999n)?.map((p) => [p.bill.id, p.amount])).toEqual([
      ['z', 998n],
      ['a', 1n],
    ]);
    expect(splitShop(shop, 2994n)?.length).toBe(3);
    expect(splitShop(shop, 2995n)).toBeNull();
    expect(splitShop(shop, 0n)).toBeNull();
  });
  it('refuses the entire payment on excess, stale preview, or a later bill', () => {
    expect(payShop(credit, shop, { ...part, amount: '29.95' })).toBeNull();
    expect(payShop(credit, shop, { ...part, amount: '20', date: '2026-01-13' })).toBeNull();
    const next = required(payShop(credit, shop, part));
    expect(payShop(next, shop, part)).toBeNull();
    expect(
      shopBills(required(payShop(credit, shop, { ...part, amount: '29.94' }))).map((s) => s.name),
    ).toEqual(['Another']);
  });
  it('subtracts previous payments and returns without paying another supplier', () => {
    const materials = credit.materials.map((b) =>
      b.id === 'z'
        ? {
            ...b,
            cuts: [{ id: 'return', date, amount: '2.25' }],
            payments: [{ ...part, amount: '7.72' }],
          }
        : b,
    );
    const site = { ...credit, materials };
    const shop = required(shopBills(site)[0]);
    const next = required(payShop(site, shop, { ...part, id: 'after-return', amount: '0.02' }));
    expect(next.materials[1]?.payments?.at(-1)?.amount).toBe('0.01');
    expect(next.materials[2]?.payments?.at(-1)?.amount).toBe('0.01');
    expect(next.materials[3]).toEqual(credit.materials[3]);
  });
  it('counts the split once in the ledger, Today and payment CSV', async () => {
    vi.spyOn(runtime, 'getWorkerHost').mockReturnValue(realEstimateWorkerHost());
    const site = required(payShop(credit, shop, part));
    expect(siteManagementSchema.safeParse(site).success).toBe(true);
    expect(shopBills(site).map((s) => s.due)).toEqual([1995n, 998n]);
    const ledger = await runSiteLedger(site, undefined, 'en');
    expect(ledger).toMatchObject({
      ok: true,
      output: { totalCost: '40.00', cashPaid: '10.07', dueToPay: '29.93' },
    });
    const rows = paymentsCsv({ ...createEmptyProject('p', '2026-01-01T00:00:00.000Z'), site })
      .split('\r\n')
      .filter((row) => row.includes(date));
    expect(rows).toHaveLength(2);
    expect(rows.join(' ')).toContain('9.98","upi');
    expect(rows.join(' ')).toContain('0.01","upi');
    const steps = todaySteps({
      site,
      stage: undefined,
      today: date,
      lang: 'en',
      moneyNote: 'budget',
    });
    expect(steps.at(-1)).toMatchObject({ state: 'done', note: expect.stringContaining('₹9.99') });
  });
});
