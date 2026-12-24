import type { SiteManagement } from '@mangotools/runtime';
import { hasFormDraft, lastFormDraft } from './useFormDraft.ts';
import type { RowAction } from './useRemoval.ts';
import type { Door } from './WhoPaid.tsx';

type Form = 'expense' | 'contractor' | 'material' | 'usage' | 'worker' | 'wage' | 'moneyWage';
export const draftKey = (project: string, form: Form, id?: string) =>
  JSON.stringify([project, form, id]);
export const unfinished = (project: string, form: Form, id?: string) =>
  hasFormDraft(draftKey(project, form, id));

export const materialKey = (project: string, kind: string | null) =>
  draftKey(project, kind === 'used' ? 'usage' : 'material');
export const materialStart = (project: string) =>
  lastFormDraft(['received', 'used'] as const, (kind) => materialKey(project, kind));

export function editDraft(project: string, form: Form, rows: readonly { id: string }[]): RowAction {
  const row = lastFormDraft(rows, (r) => draftKey(project, form, r.id));
  return row ? { mode: 'edit', id: row.id } : null;
}

export function moneyDoor(project: string, site: SiteManagement): Door {
  const choices: Door[] = [
    { who: 'other' },
    { who: 'contractor' },
    { who: 'worker' },
    ...site.workers.map((w) => ({ who: 'worker' as const, key: w.id })),
  ];
  return (
    lastFormDraft(choices, ({ who, key }) => {
      if (who === 'worker') return draftKey(project, 'moneyWage', key);
      return draftKey(project, who === 'contractor' ? 'contractor' : 'expense');
    }) ?? { who: null }
  );
}

export function labourDraft(project: string, site: SiteManagement) {
  const worker = site.workers.find((w) => unfinished(project, 'worker', w.id));
  const editing = worker ?? (unfinished(project, 'worker') ? ('new' as const) : null);
  const balances =
    !!worker || unfinished(project, 'wage') || !!editDraft(project, 'wage', site.workerPayments);
  return { editing, balances };
}
