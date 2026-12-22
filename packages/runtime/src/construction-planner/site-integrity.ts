import type { SiteManagement } from './site-types.ts';

function hasUniqueIds(items: { id: string }[]): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}

function termsValid(site: SiteManagement) {
  const terms = site.contractStages ?? [];
  const stages = new Set(site.stages.map((s) => s.id));
  return (
    hasUniqueIds(terms) &&
    terms.every(
      (c) => /^[1-9]\d{0,13}$/.test(c.amountPaise) && c.stageIds.every((id) => stages.has(id)),
    )
  );
}
function validContracts(site: SiteManagement) {
  const terms = site.contractStages ?? [];
  if (!termsValid(site)) return false;
  const totals = new Map(terms.map((c) => [c.id, BigInt(c.amountPaise)]));

  for (const e of site.expenses) {
    if (!e.contractStageId) {
      if (e.earlyReason) return false;
      continue;
    }
    const term = terms.find((c) => c.id === e.contractStageId);
    if (
      !term ||
      e.category !== 'contractor' ||
      e.amount !== e.paidAmount ||
      e.stageId !== term.stageIds[0]
    )
      return false;
    const [rs, ps = ''] = e.amount.split('.');
    const paid = BigInt(rs + ps.padEnd(2, '0'));
    const remaining = (totals.get(term.id) ?? 0n) - paid;
    if (paid <= 0n || remaining < 0n) return false;
    totals.set(term.id, remaining);
  }
  return true;
}
export function isSiteConsistent(site: SiteManagement): boolean {
  if (!hasUniqueIds(site.extraWork ?? []) || !validContracts(site)) return false;
  const lists = [site.stages, site.workers, site.workerPayments, site.materials, site.expenses];
  if (!lists.every(hasUniqueIds)) return false;
  if (!hasUniqueIds(site.choices ?? [])) return false;
  if (site.choices?.some((c) => c.stageId && !site.stages.some((stage) => stage.id === c.stageId)))
    return false;
  const workers = new Set(site.workers.map((worker) => worker.id));
  const marked = Object.values(site.attendance).flatMap((day) => Object.keys(day));
  const paid = site.workerPayments.map((payment) => payment.workerId);
  return [...marked, ...paid].every((workerId) => workers.has(workerId));
}
