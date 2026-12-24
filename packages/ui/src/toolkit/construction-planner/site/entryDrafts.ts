import type { SiteManagement } from '@mangotools/runtime';
import { hasFormDraft } from './useFormDraft.ts';
import type { RowAction } from './useRemoval.ts';
import type { Door } from './WhoPaid.tsx';

type Form = 'expense' | 'contractor' | 'material' | 'worker' | 'wage' | 'moneyWage';
export const draftKey = (project: string, form: Form, id?: string) =>
  JSON.stringify([project, form, id]);
export const unfinished = (project: string, form: Form, id?: string) =>
  hasFormDraft(draftKey(project, form, id));

export function editDraft(project: string, form: Form, rows: readonly { id: string }[]): RowAction {
  const row = rows.find((r) => unfinished(project, form, r.id));
  return row ? { mode: 'edit', id: row.id } : null;
}

export function moneyDoor(project: string, site: SiteManagement): Door {
  if (unfinished(project, 'expense')) return { who: 'other' };
  if (unfinished(project, 'contractor')) return { who: 'contractor' };
  if (unfinished(project, 'moneyWage')) return { who: 'worker' };
  const worker = site.workers.find((w) => unfinished(project, 'moneyWage', w.id));
  return worker ? { who: 'worker', key: worker.id } : { who: null };
}

export function labourDraft(project: string, site: SiteManagement) {
  const worker = site.workers.find((w) => unfinished(project, 'worker', w.id));
  const editing = worker ?? (unfinished(project, 'worker') ? ('new' as const) : null);
  const balances =
    !!worker || unfinished(project, 'wage') || !!editDraft(project, 'wage', site.workerPayments);
  return { editing, balances };
}
