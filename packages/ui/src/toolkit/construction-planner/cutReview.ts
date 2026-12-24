import type { ConstructionProject, ProjectRevision, SavedBar } from '@mangotools/runtime';
import { cutText } from './cutStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

type Check = NonNullable<ConstructionProject['barChecks']>[number];
type Signature = Omit<Check, 'revisionNumber' | 'memberId' | 'barMark'>;
const matches = (item: SavedBar, rev?: ProjectRevision) => (c: Check) =>
  c.revisionNumber === rev?.revisionNumber &&
  c.memberId === item.memberId &&
  c.barMark === item.barMark;
export const beamMain = (item: SavedBar) =>
  item.memberType === 'beam' && item.shapeDetails.shapeType !== 'closed-tie';
function columnMissing(item: SavedBar, rev?: ProjectRevision) {
  if (item.memberType !== 'column' || item.shapeDetails.shapeType === 'closed-tie') return false;
  const member = rev?.members.find((m) => m.id === item.memberId);
  return !(
    Number(item.lap?.lengthMm) > 0 ||
    Number(item.shapeDetails.dimensionsMm.extension) > 0 ||
    Number(member?.dowels?.lengthMm.value) > 0
  );
}
function valid(item: SavedBar, c?: Signature) {
  if (!c?.checked || !c.name.trim() || !/^\d{4}-\d\d-\d\d$/.test(c.date)) return false;
  const date = new Date(c.date);
  if (
    !Number.isFinite(date.valueOf()) ||
    date.toISOString().slice(0, 10) !== c.date ||
    c.date > today()
  )
    return false;
  return (
    !beamMain(item) ||
    (Number(c.startMm) > 0 &&
      Number(c.endMm) > 0 &&
      Number(c.startMm) + Number(c.endMm) < Number(item.singleBarCuttingLengthMm))
  );
}
export function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function cutReview(
  item: SavedBar,
  project?: ConstructionProject | null,
  rev?: ProjectRevision,
  lang: SiteLanguage = 'en',
) {
  const stock = project?.stockLengthMm ?? 12000;
  const check = project?.barChecks?.find(matches(item, rev));
  const signed = !!project?.stockLengthMm && valid(item, check);
  const reasons = [];
  if (rev?.memberQueries?.[item.memberId]?.trim()) reasons.push(cutText('query', lang));
  if (Number(item.singleBarCuttingLengthMm) > stock)
    reasons.push(cutText('over', lang, stock / 1000));
  if (columnMissing(item, rev)) reasons.push(cutText('column', lang));
  const blocked = !!reasons.length;
  if (beamMain(item) && !signed) reasons.push(cutText('beam', lang));
  const state = reasons.length ? 'no' : signed ? 'confirmed' : 'check';
  if (state === 'confirmed' && check) {
    reasons.push(check.name, check.date);
    if (beamMain(item))
      reasons.push(
        `${cutText('start', lang)} ${check.startMm}`,
        `${cutText('end', lang)} ${check.endMm}`,
        cutText('evidence', lang),
      );
  }
  return { state, label: cutText(state, lang), detail: reasons.join(' · '), blocked };
}
export function setStock(p: ConstructionProject, mm: number) {
  if (!Number.isSafeInteger(mm) || mm <= 0 || mm > 1000000) throw Error();
  return p.stockLengthMm === mm ? p : { ...p, stockLengthMm: mm, barChecks: [] };
}
export function saveCheck(
  p: ConstructionProject,
  rev: ProjectRevision,
  item: SavedBar,
  signature?: Signature,
) {
  const current = p.revisions.find((r) => r.revisionNumber === p.currentRevisionNumber);
  const bar = current?.calculationOutput?.bbsItems.find(
    (b) => b.memberId === item.memberId && b.barMark === item.barMark,
  );
  if (!current || current.revisionNumber !== rev.revisionNumber || !bar || !p.stockLengthMm)
    throw Error();
  const barChecks = (p.barChecks ?? []).filter((c) => !matches(bar, current)(c));
  if (signature) {
    if (!valid(bar, signature) || cutReview(bar, p, current).blocked) throw Error();
    barChecks.push({
      ...signature,
      name: signature.name.trim(),
      revisionNumber: current.revisionNumber,
      memberId: bar.memberId,
      barMark: bar.barMark,
    });
  }
  return { ...p, barChecks };
}
