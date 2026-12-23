import type {
  MaterialMovement,
  SiteExpense,
  SiteManagement,
  SiteWorker,
} from '@mangotools/runtime';
import { billState } from './billPayments.ts';
import { paise, paymentState, rupees } from './contract.ts';
import { extraState, payable, payStage, promises } from './extraWork.ts';
import {
  type ExpenseDraft,
  type ExpenseField,
  type MaterialDraft,
  type MaterialField,
  validateExpenseDraft,
} from './materialsMoneyActions.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { plainNumber } from './moneyInput.ts';
import { paymentStrings as ps } from './paymentStrings.ts';
import { formatInr } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';

type Bill = MaterialMovement | SiteExpense;

/** The paid buttons as the saved record has them, so editing changes nothing by itself. */
function paidState(bill: Bill | undefined) {
  if (!bill?.amount) return { paidMode: undefined, paidAmount: '' };
  const first = paise(bill.paidAmount ?? '') ?? 0n;
  if (first === 0n) return { paidMode: 'none' as const, paidAmount: '' };
  const { remaining, paid, cut } = billState(bill);
  const full = remaining === 0n && paid === first && cut === 0n;
  if (full) return { paidMode: 'full' as const, paidAmount: '' };
  return { paidMode: 'part' as const, paidAmount: bill.paidAmount ?? '' };
}

export function materialDraft(
  entry: MaterialMovement | undefined,
  site: SiteManagement,
  today: string,
  kind: MaterialMovement['kind'],
): MaterialDraft {
  const bill = site.materials.find((m) => m.cuts?.some((c) => c.id === entry?.id));
  return {
    date: entry?.date ?? today,
    kind: entry?.kind ?? kind,
    material: entry?.material ?? 'cement',
    unit: entry?.unit ?? 'bag',
    quantity: entry?.quantity ?? '',
    amount: entry?.amount ?? '',
    supplier: entry?.supplier ?? '',
    stageId: entry?.stageId ?? '',
    note: entry?.note ?? '',
    cutBill: bill?.id ?? '',
    cutAmount: bill?.cuts?.find((c) => c.id === entry?.id)?.amount ?? '',
    ...paidState(entry),
  };
}

export function expenseDraft(
  entry: SiteExpense | undefined,
  today: string,
  preset: Partial<ExpenseDraft> = {},
): ExpenseDraft {
  return {
    date: entry?.date ?? today,
    category: entry?.category ?? '',
    description: entry?.description ?? '',
    amount: entry?.amount ?? '',
    stageId: entry?.stageId ?? '',
    target: entry?.contractorAdvance ? 'advance' : '',
    reason: '',
    ...paidState(entry),
    ...preset,
  };
}

/** Money already given or taken off after the bill date must still fit the edited bill. */
function settledProblem<F extends 'amount' | 'date'>(
  old: Bill,
  next: Bill,
  lang: SiteLanguage,
): { field: F; error: string } | null {
  const later = [...(old.payments ?? []), ...(('cuts' in old && old.cuts) || [])];
  if (!later.length) return null;
  const sum = later.reduce((total, p) => total + (paise(p.amount) ?? 0n), 0n);
  const settled = sum + (paise(next.paidAmount ?? '') ?? 0n);
  if (settled > (paise(next.amount ?? '') ?? 0n))
    return {
      field: 'amount' as F,
      error: `${mt.belowSettled[lang]} ${formatInr(rupees(settled))}`,
    };
  if (later.some((p) => p.date < next.date))
    return { field: 'date' as F, error: mt.dateAfterPayment[lang] };
  return null;
}

type Saved<F> =
  | { error: string; field: F; next?: undefined }
  | { error?: undefined; next: SiteManagement };

const replace = <T extends { id: string }>(rows: T[], row: T) =>
  rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row];

/** What can still be given on a stage or extra, leaving the edited entry out. */
function linkedLimit(site: SiteManagement, entry: SiteExpense) {
  const without = { ...site, expenses: site.expenses.filter((e) => e.id !== entry.id) };
  const term = without.contractStages?.find((t) => t.id === entry.contractStageId);
  if (term) return payable(without, paymentState(without, term).remaining);
  const extra = without.extraWork?.find((e) => e.id === entry.extraWorkId);
  return extra ? payable(without, extraState(without, extra).remaining) : 0n;
}

/** A payment on an agreed stage or extra: only the words, the day and the figure can change. */
function saveLinked(
  site: SiteManagement,
  old: SiteExpense,
  draft: ExpenseDraft,
  lang: SiteLanguage,
): Saved<ExpenseField> {
  const checked = validateExpenseDraft({ ...draft, paidMode: 'full' }, lang);
  if (!checked.entry) return checked;
  const { amount, date, description } = checked.entry;
  const limit = linkedLimit(site, old);
  if ((paise(amount) ?? 0n) > limit)
    return { error: `${ps.tooMuch[lang]} ${formatInr(rupees(limit))}`, field: 'amount' };
  const row = { ...old, amount, paidAmount: amount, date, description };
  return { next: { ...site, expenses: replace(site.expenses, row) } };
}

/** A new payment on an agreed stage, written exactly as from the contractor page. */
function saveStage(
  site: SiteManagement,
  termId: string,
  draft: ExpenseDraft,
  lang: SiteLanguage,
): Saved<ExpenseField> {
  const checked = validateExpenseDraft({ ...draft, paidMode: 'full' }, lang);
  if (!checked.entry) return checked;
  const { id, amount, date } = checked.entry;
  const term = site.contractStages?.find((t) => t.id === termId);
  if (!term) return { error: mt.stageError[lang], field: 'target' };
  const { due, remaining } = paymentState(site, term);
  const limit = payable(site, remaining);
  if ((paise(amount) ?? 0n) > limit)
    return { error: `${ps.tooMuch[lang]} ${formatInr(rupees(limit))}`, field: 'amount' };
  if (!due && !draft.reason?.trim()) return { error: ps.needReason[lang], field: 'reason' };
  const payment = { id, date, amount, reason: draft.reason ?? '' };
  return { next: payStage(site, termId, payment) };
}

/** Whether a new contractor entry has to say which agreed stage it is for. */
export const needsTarget = (site: SiteManagement, draft: ExpenseDraft, old?: SiteExpense) =>
  !old && draft.category === 'contractor' && Boolean(site.contractStages?.length);

export const isLinked = (entry: SiteExpense | undefined) =>
  Boolean(entry?.contractStageId || entry?.extraWorkId || entry?.contractorAdvance);

export function saveExpense(
  site: SiteManagement,
  draft: ExpenseDraft,
  old: SiteExpense | undefined,
  lang: SiteLanguage,
): Saved<ExpenseField> {
  if (old && isLinked(old)) {
    if (!old.contractorAdvance) return saveLinked(site, old, draft, lang);
  } else if (needsTarget(site, draft, old)) {
    if (!draft.target) return { error: mt.stageError[lang], field: 'target' };
    if (draft.target !== 'advance') return saveStage(site, draft.target, draft, lang);
  }
  const checked = validateExpenseDraft(draft, lang);
  if (!checked.entry) return checked;
  if (!old) return { next: { ...site, expenses: [...site.expenses, checked.entry] } };
  const { paidAmount: _, stageId: __, ...kept } = old;
  const row = { ...kept, ...checked.entry, id: old.id };
  const problem = settledProblem<'amount' | 'date'>(old, row, lang);
  if (problem) return problem;
  return { next: { ...site, expenses: replace(site.expenses, row) } };
}

/** Takes off a bill what the shop gave back for this return; an earlier figure is replaced. */
function applyCut(
  site: SiteManagement,
  entry: MaterialMovement,
  draft: MaterialDraft,
  lang: SiteLanguage,
): Saved<MaterialField> {
  const materials = site.materials.map((m): MaterialMovement => {
    if (!m.cuts?.some((c) => c.id === entry.id)) return m;
    const { cuts, ...rest } = m;
    const kept = cuts.filter((c) => c.id !== entry.id);
    return kept.length ? { ...rest, cuts: kept } : rest;
  });
  const typed = plainNumber(draft.cutAmount ?? '');
  if (entry.kind !== 'returned' || !typed) return { next: { ...site, materials } };
  const bill = materials.find((m) => m.id === draft.cutBill);
  const amount = paise(typed);
  if (!bill || !amount || amount > billState(bill).remaining)
    return { error: mt.cutError[lang], field: 'cut' };
  const cut = { id: entry.id, date: entry.date, amount: rupees(amount) };
  const cuts = [...(bill.cuts ?? []), cut];
  return { next: { ...site, materials: replace(materials, { ...bill, cuts }) } };
}

/** Adds a material entry, or puts the edited one in place of the old one. */
export function saveMaterial(
  site: SiteManagement,
  entry: MaterialMovement,
  old: MaterialMovement | undefined,
  draft: MaterialDraft,
  lang: SiteLanguage,
): Saved<MaterialField> {
  const row = old
    ? {
        ...entry,
        id: old.id,
        ...(old.payments && { payments: old.payments }),
        ...(old.cuts && { cuts: old.cuts }),
      }
    : entry;
  if (old) {
    const problem = settledProblem<'amount' | 'date'>(old, row, lang);
    if (problem) return problem;
  }
  return applyCut({ ...site, materials: replace(site.materials, row) }, row, draft, lang);
}

/** True when another worker already has this name. */
export const sameName = (workers: readonly SiteWorker[], name: string, id?: string) =>
  workers.some((w) => w.id !== id && w.name.trim().toLowerCase() === name.trim().toLowerCase());

const WAGE_WORDS = /मज़दूरी|मजदूरी|दिहाड़ी|पगार|\bwages?\b|\bsalary\b/i;

/** Words that show a worker's pay is being written as an expense, which counts it twice. */
export function looksLikeWage(text: string, workers: readonly SiteWorker[]): boolean {
  const typed = text.toLowerCase();
  if (WAGE_WORDS.test(typed)) return true;
  return workers.some((worker) => {
    const name = worker.name.trim().toLowerCase();
    const first = name.split(/\s+/)[0] ?? '';
    return (name.length > 1 && typed.includes(name)) || (first.length > 2 && typed.includes(first));
  });
}
