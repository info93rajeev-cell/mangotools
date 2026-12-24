import type { ExtraWork, PaymentProof, SiteManagement } from '@mangotools/runtime';
import { billState } from './billPayments.ts';
import { paise, pay, paymentProof, paymentState, rupees } from './contract.ts';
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
  if (amount > payable(site, extraState(site, item).remaining)) return site;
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
/** Approved price cuts. They belong to no single stage, so they come off the whole contract. */
export function reductions(site: SiteManagement): bigint {
  return (site.extraWork ?? [])
    .filter((item) => item.status === 'approved' && BigInt(item.pricePaise) < 0n)
    .reduce((sum, item) => sum - BigInt(item.pricePaise), 0n);
}
/** Money given to the contractor against the whole contract, not one stage. */
export function advances(site: SiteManagement): bigint {
  return site.expenses
    .filter((e) => e.contractorAdvance)
    .reduce((sum, e) => sum + (paise(e.amount) ?? 0n), 0n);
}
/** Contractor money written as an ordinary expense. The agreement does not know about it. */
export function otherContractorPayments(site: SiteManagement) {
  return site.expenses.filter(
    (e) =>
      e.category === 'contractor' && !e.contractStageId && !e.extraWorkId && !e.contractorAdvance,
  );
}
export const hasAgreement = (site: SiteManagement) =>
  Boolean(site.contractStages?.length || site.extraWork?.some((e) => e.status === 'approved'));
/** Only a bill that is fully paid can become an advance, so no rupee is counted twice. */
export function countAsAdvance(site: SiteManagement, id: string): SiteManagement {
  const entry = otherContractorPayments(site).find((e) => e.id === id);
  if (!entry || billState(entry).remaining !== 0n) return site;
  const expenses = site.expenses.map((e) =>
    e.id === id ? { ...e, contractorAdvance: true as const } : e,
  );
  return { ...site, expenses };
}
/**
 * Money promised to the contractor and not yet given. "due" is for finished and checked stages;
 * "later" is for the other agreed stages and approved extra work. A price cut comes off what is
 * due later first, then off what is due now. An advance without a stage comes off what is due now.
 * "overpaid" is what was given beyond the new total.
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
  for (const item of site.extraWork ?? []) later += extraState(site, item).remaining;
  const left = due + later - reductions(site) - advances(site);
  const total = left > 0n ? left : 0n;
  // A price cut lowers later stages first. Money already in his hand lowers what he is owed today.
  const owedNow = due - advances(site);
  const dueNow = owedNow <= 0n ? 0n : owedNow < total ? owedNow : total;
  const overpaid = left < 0n && hasAgreement(site) ? -left : 0n;
  return { due: dueNow, later: total - dueNow, total, overpaid };
}
/** The most that can still be paid on one stage or extra without passing the contract total. */
export function payable(site: SiteManagement, remaining: bigint): bigint {
  const { total } = promises(site);
  return remaining < total ? remaining : total;
}
/** Records a stage payment only within the new contract total. */
export function payStage(site: SiteManagement, termId: string, payment: Parameters<typeof pay>[2]) {
  const amount = paise(payment.amount);
  return amount && amount > promises(site).total ? site : pay(site, termId, payment);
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
