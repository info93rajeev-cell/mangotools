import type { ExtraWork, SiteManagement } from '@mangotools/runtime';
import { paise, rupees } from './contract.ts';
export function signedPrice(value: string) {
  const raw = value.trim();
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
    budget: budget === null ? null : budget + changes,
  };
}
export function adjustedPlan(site: SiteManagement) {
  if (!site.plan?.totalBudget) return site.plan;
  const { budget } = totals(site);
  return budget === null ? site.plan : { ...site.plan, totalBudget: rupees(budget) };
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
  const next = { ...site, extraWork };
  const { budget } = totals(next);
  if (budget !== null && (budget < 0n || budget > 99999999999999n)) return site;
  return next;
}
