import type {
  BuildModel,
  ContractStage,
  MemberSiteLink,
  PaymentProof,
  SiteManagement,
  SiteStage,
} from '@mangotools/runtime';
import { plainNumber } from './moneyInput.ts';
import { isTicked, stageChecks } from './stageChecks.ts';
import { stageTemplateById } from './stageStrings.ts';
export function paise(input: string) {
  const raw = plainNumber(input);
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(raw)) return null;
  const [r, p = ''] = raw.split('.');
  return BigInt(r + p.padEnd(2, '0'));
}
export function rupees(amount: bigint) {
  const digits = String(amount < 0n ? -amount : amount).padStart(3, '0');
  return `${(amount < 0n ? '-' : '') + digits.slice(0, -2)}.${digits.slice(-2)}`;
}
export function stageComplete(stage: SiteStage | undefined) {
  if (stage?.status !== 'done') return false;
  const template = stageTemplateById(stage.templateId);
  // Checks and holds that came later never take back money that was already due.
  if (template?.hold && !template.holdAdded && !stage.holdPointConfirmedBy?.trim()) return false;
  return stageChecks(stage, template).every((c) => isTicked(stage.checksDone, c.id));
}
export function paymentState(site: SiteManagement, term: ContractStage) {
  const due =
    term.stageIds.length > 0 &&
    term.stageIds.every((id) => stageComplete(site.stages.find((s) => s.id === id)));
  const entries = site.expenses.filter((e) => e.contractStageId === term.id);
  const paid = entries.reduce((sum, e) => sum + (paise(e.amount) ?? 0n), 0n);
  const remaining = BigInt(term.amountPaise) - paid;
  const state = remaining <= 0n ? 'paid' : paid > 0n ? 'part paid' : due ? 'due' : 'not due';
  return { entries, paid, remaining, due, state };
}
export function addTerm(site: SiteManagement, term: ContractStage) {
  const terms = site.contractStages ?? [];
  if (terms.some((t) => t.id === term.id)) return site;
  if (
    !term.name.trim() ||
    !term.stageIds.length ||
    !term.stageIds.every((id) => site.stages.some((s) => s.id === id))
  )
    return site;
  return { ...site, contractStages: [...terms, term] };
}
/** An agreed stage can go only while no money is recorded against it. */
export function removeTerm(site: SiteManagement, termId: string) {
  if (site.expenses.some((e) => e.contractStageId === termId)) return site;
  return { ...site, contractStages: site.contractStages?.filter((t) => t.id !== termId) };
}
/** Only what was filled in, so an empty box is never stored. */
export function paymentProof(p: PaymentProof): PaymentProof {
  const receivedBy = p.receivedBy?.trim();
  const reference = p.reference?.trim();
  return {
    ...(p.paidVia && { paidVia: p.paidVia }),
    ...(receivedBy && { receivedBy }),
    ...(reference && { reference }),
  };
}
interface Payment extends PaymentProof {
  id: string;
  date: string;
  amount: string;
  reason: string;
}
export function pay(site: SiteManagement, termId: string, p: Payment) {
  const term = site.contractStages?.find((t) => t.id === termId);
  if (!term || site.expenses.some((e) => e.id === p.id)) return site;
  const { due, remaining } = paymentState(site, term);
  const amount = paise(p.amount);
  if (!amount || amount > remaining || !p.date || (!due && !p.reason.trim())) return site;
  const value = rupees(amount);
  const entry = {
    id: p.id,
    date: p.date,
    category: 'contractor' as const,
    description: term.name,
    amount: value,
    paidAmount: value,
    contractStageId: term.id,
    stageId: term.stageIds[0],
    ...paymentProof(p),
    ...(!due && { earlyReason: p.reason.trim() }),
  };
  return { ...site, expenses: [...site.expenses, entry] };
}
/** A fault counts until someone has checked the repair and closed it. */
export function openFaults(term: ContractStage, model?: BuildModel, links: MemberSiteLink[] = []) {
  const members = new Set(
    links.filter((l) => l.stageId && term.stageIds.includes(l.stageId)).map((l) => l.memberId),
  );
  const ids = new Set(term.partIds);
  for (const p of model?.parts ?? []) if (p.memberId && members.has(p.memberId)) ids.add(p.id);
  return (model?.faults ?? []).filter((f) => f.status !== 'closed' && ids.has(f.partId));
}
