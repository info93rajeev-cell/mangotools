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
function toPaise(amount: string) {
  const [rupees = '0', part = ''] = amount.split('.');
  return BigInt(rupees + part.padEnd(2, '0'));
}

/** The money given on one bill plus what the shop took off it. */
function settled(bill: SiteManagement['materials'][number] | SiteManagement['expenses'][number]) {
  const parts = [...(bill.payments ?? []), ...(('cuts' in bill && bill.cuts) || [])];
  return parts.reduce((sum, p) => sum + toPaise(p.amount), toPaise(bill.paidAmount ?? '0'));
}

/** Part payments never add up to more than the bill they belong to. */
function validPartPayments(site: SiteManagement) {
  return [...site.materials, ...site.expenses].every((bill) => {
    const cuts = 'cuts' in bill ? (bill.cuts ?? []) : [];
    if (!bill.payments && !cuts.length) return true;
    if (!hasUniqueIds(bill.payments ?? []) || !hasUniqueIds(cuts)) return false;
    return settled(bill) <= toPaise(bill.amount ?? '0');
  });
}

/** Money for extra work needs an approved item and never passes its price. */
function validExtraPayments(site: SiteManagement) {
  const left = new Map(
    (site.extraWork ?? [])
      .filter((item) => item.status === 'approved')
      .map((item) => [item.id, BigInt(item.pricePaise)]),
  );
  for (const e of site.expenses) {
    if (!e.extraWorkId) continue;
    const rest = (left.get(e.extraWorkId) ?? 0n) - toPaise(e.amount);
    if (rest < 0n || e.contractStageId || e.amount !== e.paidAmount) return false;
    left.set(e.extraWorkId, rest);
  }
  return true;
}

/** A contractor advance is money already given in full, and belongs to no stage or extra. */
function validAdvances(site: SiteManagement) {
  return site.expenses.every(
    (e) =>
      !e.contractorAdvance ||
      (e.category === 'contractor' &&
        !e.contractStageId &&
        !e.extraWorkId &&
        settled(e) === toPaise(e.amount)),
  );
}

export function isSiteConsistent(site: SiteManagement): boolean {
  if (!hasUniqueIds(site.extraWork ?? []) || !validContracts(site)) return false;
  if (!validPartPayments(site) || !validExtraPayments(site) || !validAdvances(site)) return false;
  const lists = [site.stages, site.workers, site.workerPayments, site.materials, site.expenses];
  if (!lists.every(hasUniqueIds)) return false;
  if (!hasUniqueIds(site.choices ?? []) || !hasUniqueIds(site.issues ?? [])) return false;
  if (site.choices?.some((c) => c.stageId && !site.stages.some((stage) => stage.id === c.stageId)))
    return false;
  const workers = new Set(site.workers.map((worker) => worker.id));
  const marked = Object.values(site.attendance).flatMap((day) => Object.keys(day));
  const paid = site.workerPayments.map((payment) => payment.workerId);
  return [...marked, ...paid].every((workerId) => workers.has(workerId));
}
