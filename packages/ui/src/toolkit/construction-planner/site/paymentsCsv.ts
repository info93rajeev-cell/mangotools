import type {
  ConstructionProject,
  PartPayment,
  PaymentProof,
  SiteExpense,
  SiteManagement,
} from '@mangotools/runtime';
import { csvCell } from '../bbsReport.ts';
import { paise } from './contract.ts';

interface Given extends PaymentProof {
  date: string;
  amount: string;
  paidTo: string;
  type: string;
  what: string;
  note?: string | undefined;
}

type Bill = Pick<Given, 'date' | 'paidTo' | 'type' | 'what' | 'note'> &
  PaymentProof & { paidAmount?: string | undefined; payments?: PartPayment[] | undefined };

/** The money given on the bill date and each later part, as separate payments. */
function fromBill({ paidAmount = '0', payments = [], ...bill }: Bill): Given[] {
  const { date, paidTo, type, what } = bill;
  const later = payments.map((part) => ({ ...part, paidTo, type, what }));
  return [{ ...bill, date, amount: paidAmount }, ...later].filter(
    (p) => (paise(p.amount) ?? 0n) > 0n,
  );
}

function expenseType(e: SiteExpense): string {
  if (e.extraWorkId) return 'extra work';
  return e.contractStageId ? 'contract stage' : e.category;
}

function allPayments(site: SiteManagement): Given[] {
  const names = new Map(site.workers.map((w) => [w.id, w.name]));
  return [
    ...site.workerPayments.map((p) => ({
      ...p,
      paidTo: names.get(p.workerId) ?? p.workerId,
      type: p.kind,
      what: 'labour',
    })),
    ...site.materials.flatMap((m) =>
      fromBill({ ...m, paidTo: m.supplier ?? '', type: 'material', what: m.material }),
    ),
    ...site.expenses.flatMap((e) =>
      fromBill({
        ...e,
        paidTo: e.receivedBy ?? '',
        type: expenseType(e),
        what: e.description,
        note: e.earlyReason,
      }),
    ),
  ];
}

/** Same dated cash movements as the payment export, including later payments. */
export function paidOn(site: SiteManagement, date: string) {
  return allPayments(site).reduce(
    (total, p) => (p.date === date ? total + (paise(p.amount) ?? 0n) : total),
    0n,
  );
}

/** Every rupee given, one row per payment, so the record can settle a dispute. */
export function paymentsCsv({ id, name, site }: ConstructionProject): string {
  const headers =
    'Project ID,Project name,Date,Paid to,Type,For,Amount,Paid by,Received by,Reference,Note';
  const rows = (site ? allPayments(site) : [])
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((p) =>
      [
        id,
        name,
        p.date,
        p.paidTo,
        p.type,
        p.what,
        p.amount,
        p.paidVia ?? '',
        p.receivedBy ?? '',
        p.reference ?? '',
        p.note ?? '',
      ]
        .map(csvCell)
        .join(','),
    );
  return [headers, ...rows].join('\r\n');
}
