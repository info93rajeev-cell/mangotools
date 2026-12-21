import type { SiteManagement } from './site-types.ts';

function hasUniqueIds(items: { id: string }[]): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}

/** Every attendance mark and payment must belong to a saved worker; record ids must be unique. */
export function isSiteConsistent(site: SiteManagement): boolean {
  const lists = [site.stages, site.workers, site.workerPayments, site.materials, site.expenses];
  if (!lists.every(hasUniqueIds)) return false;
  const workers = new Set(site.workers.map((worker) => worker.id));
  const marked = Object.values(site.attendance).flatMap((day) => Object.keys(day));
  const paid = site.workerPayments.map((payment) => payment.workerId);
  return [...marked, ...paid].every((workerId) => workers.has(workerId));
}
