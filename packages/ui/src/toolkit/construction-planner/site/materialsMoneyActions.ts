import type { MaterialMovement, SiteExpense, SiteManagement } from '@mangotools/runtime';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { plainNumber } from './moneyInput.ts';
import { localTodayIso } from './siteFormat.ts';
import {
  EXPENSE_CATEGORY_LABELS,
  siteMaterialsStrings as ms,
} from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;
const QTY_RE = /^\d{1,12}(\.\d{1,4})?$/;

export function parseValidMoney(value: string): string | null {
  const t = plainNumber(value);
  if (!MONEY_RE.test(t) || Number(t) <= 0) return null;
  return t;
}

export function parseNonNegMoney(value: string): string | null {
  const t = plainNumber(value);
  if (!MONEY_RE.test(t)) return null;
  return t;
}

export type PaidMode = 'full' | 'part' | 'none';

/** The typed part is used only for a part payment. */
function paidNow(mode: PaidMode | undefined, bill: string, typed: string): string {
  if (mode === 'full') return bill.trim();
  return mode === 'none' ? '' : typed.trim();
}

/** The box an error belongs to. */
export type MaterialField = 'name' | 'unit' | 'qty' | 'date' | 'amount' | 'paid' | 'cut';
export type ExpenseField = 'cat' | 'desc' | 'amount' | 'date' | 'paid' | 'target' | 'reason';

export interface MaterialDraft {
  /** Never chosen for the user: undefined until a button is pressed. */
  paidMode?: PaidMode | undefined;
  date: string;
  kind: MaterialMovement['kind'];
  material: string;
  unit: string;
  quantity: string;
  amount: string;
  paidAmount: string;
  supplier: string;
  stageId: string;
  note: string;
  /** For a return: the bill it lowers and by how much. */
  cutBill?: string;
  cutAmount?: string;
}

function validateReceivedBill(
  rawBill: string,
  rawPaid: string,
  lang: SiteLanguage,
): { error?: string; amount?: string; paidAmount?: string } {
  if (!rawBill && !rawPaid) return {};
  if (rawPaid && !rawBill) return { error: ms.paidWithoutBillError[lang] };
  const bill = parseNonNegMoney(rawBill);
  if (!bill) return { error: ms.billMoneyError[lang] };
  if (!rawPaid) return { amount: bill };
  const paid = parseNonNegMoney(rawPaid);
  if (!paid) return { error: ms.billMoneyError[lang] };
  if (Number(paid) > Number(bill)) return { error: ms.overpaidError[lang] };
  return { amount: bill, paidAmount: paid };
}

/** A bill needs a chosen paid state; a part payment needs its figure. */
function paidProblem(
  mode: PaidMode | undefined,
  amount: string,
  typed: string,
  lang: SiteLanguage,
): string | null {
  if (!amount.trim() || typed.trim()) return null;
  if (mode === undefined) return mt.paidAsk[lang];
  return mode === 'part' ? mt.partError[lang] : null;
}

type Failure<F> = { error: string; field: F; entry?: undefined };
type Result<T, F> = Failure<F> | { error?: undefined; field?: undefined; entry: T };

function basicProblem(draft: MaterialDraft, lang: SiteLanguage): Failure<MaterialField> | null {
  if (!draft.material.trim()) return { error: mt.nameError[lang], field: 'name' };
  if (!draft.unit.trim()) return { error: mt.unitError[lang], field: 'unit' };
  const qty = plainNumber(draft.quantity);
  if (!QTY_RE.test(qty) || Number(qty) <= 0) return { error: ms.qtyError[lang], field: 'qty' };
  if (draft.date > localTodayIso()) return { error: ms.futureDateError[lang], field: 'date' };
  return null;
}

export function validateMaterialDraft(
  draft: MaterialDraft,
  lang: SiteLanguage,
): Result<MaterialMovement, MaterialField> {
  const problem = basicProblem(draft, lang);
  if (problem) return problem;
  const material = draft.material.trim();
  const unit = draft.unit.trim();
  const qty = plainNumber(draft.quantity);
  const received = draft.kind === 'received';

  const billCheck = received
    ? validateReceivedBill(
        draft.amount.trim(),
        paidNow(draft.paidMode, draft.amount, draft.paidAmount),
        lang,
      )
    : {};
  if (billCheck.error) return { error: billCheck.error, field: 'amount' };
  const unpaid = received && paidProblem(draft.paidMode, draft.amount, draft.paidAmount, lang);
  if (unpaid) return { error: unpaid, field: 'paid' };

  const supplier = draft.supplier.trim();
  const note = draft.note.trim();
  return {
    entry: {
      id: crypto.randomUUID(),
      date: draft.date,
      kind: draft.kind,
      material,
      unit,
      quantity: qty,
      ...(billCheck.amount ? { amount: billCheck.amount } : {}),
      ...(billCheck.paidAmount ? { paidAmount: billCheck.paidAmount } : {}),
      ...(supplier ? { supplier } : {}),
      ...(draft.stageId ? { stageId: draft.stageId } : {}),
      ...(note ? { note } : {}),
    },
  };
}

export function addMaterialMovement(site: SiteManagement, entry: MaterialMovement): SiteManagement {
  return { ...site, materials: [...site.materials, entry] };
}

export function removeMaterialMovement(site: SiteManagement, id: string): SiteManagement {
  return { ...site, materials: site.materials.filter((m) => m.id !== id) };
}

export interface ExpenseDraft {
  paidMode?: PaidMode | undefined;
  date: string;
  /** Empty until chosen. */
  category: SiteExpense['category'] | '';
  description: string;
  amount: string;
  paidAmount: string;
  stageId: string;
  /** Contractor money with an agreement: a stage payment id, "advance" or not yet chosen. */
  target?: string;
  /** Why a stage is paid before its work is finished. */
  reason?: string;
}

/** An advance is money already given, whatever the paid buttons say. */
function expensePaid(draft: ExpenseDraft, advance: boolean, lang: SiteLanguage) {
  if (advance) return { paid: parseValidMoney(draft.amount) ?? '' };
  const unpaid = paidProblem(draft.paidMode, draft.amount, draft.paidAmount, lang);
  if (unpaid) return { error: unpaid };
  const typed = paidNow(draft.paidMode, draft.amount, draft.paidAmount);
  const paid = typed ? parseNonNegMoney(typed) : '';
  if (paid === null) return { error: ms.billMoneyError[lang] };
  return { paid };
}

export function validateExpenseDraft(
  draft: ExpenseDraft,
  lang: SiteLanguage,
): Result<SiteExpense, ExpenseField> {
  const { category } = draft;
  if (!category) return { error: mt.typeError[lang], field: 'cat' };
  const amt = parseValidMoney(draft.amount);
  if (!amt) return { error: mt.amountError[lang], field: 'amount' };
  if (draft.date > localTodayIso()) return { error: ms.futureDateError[lang], field: 'date' };

  const advance = category === 'contractor' && draft.target === 'advance';
  const { paid = '', error } = expensePaid(draft, advance, lang);
  if (error) return { error, field: 'paid' };
  if (Number(paid) > Number(amt)) return { error: ms.overpaidError[lang], field: 'paid' };

  return {
    entry: {
      id: crypto.randomUUID(),
      date: draft.date,
      category,
      // The type names an entry that has no words of its own.
      description: draft.description.trim() || EXPENSE_CATEGORY_LABELS[category][lang],
      amount: amt,
      ...(paid ? { paidAmount: paid } : {}),
      ...(draft.stageId ? { stageId: draft.stageId } : {}),
      ...(advance ? { contractorAdvance: true as const } : {}),
    },
  };
}

export function addSiteExpense(site: SiteManagement, entry: SiteExpense): SiteManagement {
  return { ...site, expenses: [...site.expenses, entry] };
}

export function removeSiteExpense(site: SiteManagement, id: string): SiteManagement {
  return { ...site, expenses: site.expenses.filter((e) => e.id !== id) };
}
