import type { ExtraWork, PaymentProof, SiteManagement } from '@mangotools/runtime';
import { paise, paymentProof, paymentState, rupees } from './contract.ts';
import { plainNumber } from './moneyInput.ts';

export function signedPrice(value: string) {
  const raw = plainNumber(value);
  const price = paise(raw.replace(/^[+-]/, ''));
  if (price === null) return null;
  return raw.startsWith('-') ? -price : price;
}
export function totals(site: SiteManagement) {
  const agreed = (site.contractStages ?? []).reduce((a, c) => a + BigInt(c.amountPaise), 0n);
  const approved = (site.extraWork ?? []).filter((e) => e.status === 'approved');
  const changes = approved.reduce((a, c) => a + BigInt(c.pricePaise), 0n);
  const budget = paise(site.plan?.totalBudget ?? '');
  return {
    agreed,
    changes,
    total: agreed + changes,
    budget,
  };
}
/** What an approved extra still needs. A reduction needs nothing. */
export function extraState(site: SiteManagement, item: ExtraWork) {
  const entries = site.expenses.filter((e) => e.extraWorkId === item.id);
  const paid = entries.reduce((sum, e) => sum + (paise(e.amount) ?? 0n), 0n);
  const price = item.status === 'approved' ? BigInt(item.pricePaise) : 0n;
  return { entries, paid, remaining: price > paid ? price - paid : 0n };
}
export function payExtra(
  site: SiteManagement,
  id: string,
  p: PaymentProof & { id: string; date: string; amount: string },
) {
  const item = site.extraWork?.find((e) => e.id === id);
  const amount = paise(p.amount);
  if (!item || !amount || !p.date || site.expenses.some((e) => e.id === p.id)) return site;
  if (amount > extraState(site, item).remaining) return site;
  const value = rupees(amount);
  const entry = {
    id: p.id,
    date: p.date,
    category: 'contractor' as const,
    description: item.change,
    amount: value,
    paidAmount: value,
    extraWorkId: id,
    ...paymentProof(p),
  };
  return { ...site, expenses: [...site.expenses, entry] };
}
/**
 * Money promised to the contractor and not yet given. "due" is for finished and checked stages;
 * "later" is for the other agreed stages and approved extra work.
 */
export function promises(site: SiteManagement) {
  let due = 0n;
  let later = 0n;
  for (const term of site.contractStages ?? []) {
    const state = paymentState(site, term);
    if (state.remaining <= 0n) continue;
    if (state.due) due += state.remaining;
    else later += state.remaining;
  }
  for (const item of site.extraWork ?? []) {
    if (item.status !== 'approved') continue;
    const price = BigInt(item.pricePaise);
    later += price < 0n ? price : extraState(site, item).remaining;
  }
  return { due, later: later > 0n ? later : 0n };
}
export function propose(site: SiteManagement, item: ExtraWork) {
  const prior = site.extraWork ?? [];
  if (item.status !== 'proposed' || prior.some((e) => e.id === item.id)) return site;
  return { ...site, extraWork: [...prior, item] };
}
export type Decision = {
  id: string;
  status: 'approved' | 'refused';
  decidedOn: string;
  decidedBy: string;
};
export function decide(site: SiteManagement, d: Decision) {
  const previous = site.extraWork?.find((e) => e.id === d.id);
  if (previous?.status !== 'proposed' || !d.decidedBy.trim() || d.decidedOn < previous.date)
    return site;
  const extraWork = site.extraWork?.map((e) => (e.id === d.id ? { ...e, ...d } : e));
  return { ...site, extraWork };
}
