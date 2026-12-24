import type { SiteWorker } from '@mangotools/runtime';
import { sameName } from './entryEdit.ts';

/** Name and trade, and the phone too when two workers share a name. */
export function workerWords(worker: SiteWorker, all: readonly SiteWorker[]): string {
  const phone = sameName(all, worker.name, worker.id) ? worker.phone : undefined;
  return [worker.name, worker.trade, phone].filter(Boolean).join(' · ');
}
