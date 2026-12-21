import { type OpWarning, warning } from '@mangotools/core';
import { add, isNegative, sub } from '@mangotools/engine-numeric';
import type { LedgerInput, LedgerOutput } from './schema.ts';
import { inPeriod, throughEnd } from './validate.ts';

type Stock = LedgerOutput['stock'][number];
export function materialBook(input: LedgerInput, warnings: OpWarning[]) {
  const groups = new Map<string, Stock>();
  const negative = new Map<string, number>();
  let material = '0';
  let paid = '0';
  for (const [i, row] of input.materials.entries()) {
    const { date, unit, material: name, kind, quantity } = row;
    if (!throughEnd(input, date)) continue;
    const key = JSON.stringify([name, unit]);
    const item = groups.get(key) ?? {
      material: name,
      unit,
      received: '0',
      used: '0',
      returned: '0',
      wasted: '0',
      inHand: '0',
    };
    groups.set(key, item);
    const change = kind === 'received' ? add : sub;
    item.inHand = change(item.inHand, quantity);
    updateNegative(negative, key, item, i);
    if (!inPeriod(input, date)) continue;
    item[kind] = add(item[kind], quantity);
    if (kind !== 'received') continue;
    if (row.amount === undefined)
      warnings.push(warning('ESTIMATE_MISSING_BILL', { path: `materials.${i}.amount` }));
    material = add(material, row.amount ?? '0');
    paid = add(paid, row.paidAmount ?? '0');
  }
  for (const i of negative.values())
    warnings.push(warning('ESTIMATE_NEGATIVE_STOCK', { path: `materials.${i}.quantity` }));
  return { stock: [...groups.values()], material, paid };
}
function updateNegative(negative: Map<string, number>, key: string, item: Stock, index: number) {
  if (isNegative(item.inHand)) negative.set(key, index);
  else negative.delete(key);
}
