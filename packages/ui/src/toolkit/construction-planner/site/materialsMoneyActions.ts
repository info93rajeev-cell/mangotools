import type { MaterialMovement, SiteExpense, SiteManagement } from '@mangotools/runtime';
import { plainNumber } from './moneyInput.ts';
import { localTodayIso } from './siteFormat.ts';
import { siteMaterialsStrings as ms, siteMoneyStrings as my } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

export interface MaterialPreset {
  id: 'cement' | 'steel' | 'sand' | 'aggregate' | 'bricks';
  unit: string;
  rateUnitLabel: { hi: string; en: string };
}

export const MATERIAL_PRESETS: readonly MaterialPreset[] = [
  { id: 'cement', unit: 'bag', rateUnitLabel: { hi: 'बोरी (50 kg)', en: '50 kg bag' } },
  { id: 'steel', unit: 'kg', rateUnitLabel: { hi: 'किलो (kg)', en: 'kg' } },
  { id: 'sand', unit: 'cft', rateUnitLabel: { hi: 'घन फुट (cft)', en: 'cft' } },
  { id: 'aggregate', unit: 'cft', rateUnitLabel: { hi: 'घन फुट (cft)', en: 'cft' } },
  { id: 'bricks', unit: 'nos', rateUnitLabel: { hi: 'नग (ईंट)', en: 'brick' } },
];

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

export interface MaterialDraft {
  paidMode?: PaidMode;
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

export function validateMaterialDraft(
  draft: MaterialDraft,
  lang: SiteLanguage,
): { error?: string; entry?: MaterialMovement } {
  const material = draft.material.trim();
  const unit = draft.unit.trim();
  if (!material || !unit) return { error: ms.materialNameError[lang] };

  if (draft.date > localTodayIso()) return { error: ms.futureDateError[lang] };
  const qty = plainNumber(draft.quantity);
  if (!QTY_RE.test(qty) || Number(qty) <= 0) return { error: ms.qtyError[lang] };

  const billCheck =
    draft.kind === 'received'
      ? validateReceivedBill(
          draft.amount.trim(),
          paidNow(draft.paidMode, draft.amount, draft.paidAmount),
          lang,
        )
      : {};
  if (billCheck.error) return { error: billCheck.error };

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
  paidMode?: PaidMode;
  date: string;
  category: SiteExpense['category'];
  description: string;
  amount: string;
  paidAmount: string;
  stageId: string;
}

export function validateExpenseDraft(
  draft: ExpenseDraft,
  lang: SiteLanguage,
): { error?: string; entry?: SiteExpense } {
  const desc = draft.description.trim();
  const amt = parseValidMoney(draft.amount);
  if (!desc || !amt) return { error: my.expenseDescError[lang] };
  if (draft.date > localTodayIso()) return { error: ms.futureDateError[lang] };

  const typedPaid = paidNow(draft.paidMode, draft.amount, draft.paidAmount);
  const paid = typedPaid ? parseNonNegMoney(typedPaid) : '';
  if (paid === null) return { error: ms.billMoneyError[lang] };
  if (Number(paid) > Number(amt)) return { error: ms.overpaidError[lang] };

  return {
    entry: {
      id: crypto.randomUUID(),
      date: draft.date,
      category: draft.category,
      description: desc,
      amount: amt,
      ...(paid ? { paidAmount: paid } : {}),
      ...(draft.stageId ? { stageId: draft.stageId } : {}),
    },
  };
}

export function addSiteExpense(site: SiteManagement, entry: SiteExpense): SiteManagement {
  return { ...site, expenses: [...site.expenses, entry] };
}

export function removeSiteExpense(site: SiteManagement, id: string): SiteManagement {
  return { ...site, expenses: site.expenses.filter((e) => e.id !== id) };
}
