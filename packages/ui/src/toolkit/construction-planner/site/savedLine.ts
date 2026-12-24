import { paise, rupees } from './contract.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { formatInr } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';

export const money = (amount: bigint) => formatInr(rupees(amount));

/** "Saved: ₹3,500, tractor hire". */
export function savedLine(lang: SiteLanguage, what: string, amount?: string): string {
  const value = amount ? paise(amount) : null;
  return `${mt.saved[lang]}: ${[value === null ? '' : money(value), what].filter(Boolean).join(', ')}`;
}

/** What a payment leaves behind: still to pay, an advance, or nothing. */
export function dueAfter(lang: SiteLanguage, left: bigint): string {
  if (left > 0n) return `${mt.stillDue[lang]} ${money(left)}`;
  if (left < 0n) return `${mt.nowAdvance[lang]} ${money(-left)}`;
  return mt.allPaid[lang];
}
