import { barText } from './barStrings.ts';
import type { MemberDraft, MemberInput } from './memberDraft.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export const groups = {
  footing: ['bottomMeshX', 'bottomMeshY'],
  beam: ['top', 'bottom', 'stirrups'],
  column: ['main', 'ties'],
  slab: ['main', 'distribution'],
} as const;
const angleKey = (type: string) => (type === 'beam' ? 'stirrupHookAngle' : 'tieHookAngle');
export const fixedLink = (d: MemberDraft) =>
  d.method === 'is2502-method-a' && (d.type === 'column' || d.type === 'beam');
export function readBarInputs(m: MemberInput, v: Record<string, string>) {
  if (m.mainBarsRunAlong) v.mainBarsRunAlong = m.mainBarsRunAlong;
  if (m.hangerEnds) v.hangerEnds = m.hangerEnds;
  for (const [key, lap] of Object.entries(m.laps ?? {})) {
    v[key + 'Count'] = String(lap.count.value);
    v[key + 'Length'] = String(lap.lengthMm.value);
  }
}

function invalidLaps(d: MemberDraft) {
  const v = d.values;
  for (const key of groups[d.type]) {
    const n = v[key + 'Count'],
      l = v[key + 'Length'];
    if (!n && !l) continue;
    if (
      !Number.isSafeInteger(Number(n)) ||
      !(Number(n) > 0) ||
      !Number.isFinite(Number(l)) ||
      !(Number(l) > 0)
    )
      return true;
    if (
      key === 'main' &&
      d.type === 'column' &&
      d.method === 'site-practice-method-b' &&
      Number(v.mainBarLapOrEndExtensionMm) > 0
    )
      return true;
  }
  return false;
}

export function barError(d: MemberDraft) {
  const v = d.values;
  if (d.type === 'slab' && !['length', 'width'].includes(v.mainBarsRunAlong)) return 'confirm';
  if (d.type === 'beam' && !['straight', 'l-both', 'u-both'].includes(v.hangerEnds)) return 'ends';
  if (d.type === 'beam' && d.method === 'site-practice-method-b') {
    const hasLeg = Number(v.topBarEndHookLengthMm) > 0;
    if ((v.hangerEnds === 'straight') === hasLeg) return 'legMismatch';
  }
  if (fixedLink(d) && !['90', '135', '180'].includes(v[angleKey(d.type)])) return 'angle';
  if (invalidLaps(d)) return 'lapError';
  return undefined;
}

export function addBarInputs(d: MemberDraft, result: Record<string, unknown>) {
  const error = barError(d);
  if (error) throw new Error(barText(error));
  const v = d.values;
  if (d.type === 'slab') result.mainBarsRunAlong = v.mainBarsRunAlong;
  if (d.type === 'beam') result.hangerEnds = v.hangerEnds;
  const tracked = (value: string) => ({
    value: Number(value),
    origin: 'typed',
    confirmedByUser: true,
  });
  if (fixedLink(d)) {
    const key = angleKey(d.type);
    result[key] = tracked(v[key]);
  }
  const laps: Record<string, unknown> = {};
  for (const key of groups[d.type]) {
    if (v[key + 'Count'])
      laps[key] = { count: tracked(v[key + 'Count']), lengthMm: tracked(v[key + 'Length']) };
  }
  if (Object.keys(laps).length) result.laps = laps;
}

export function missingChoice(m: MemberInput) {
  if (m.memberType === 'slab' && !m.mainBarsRunAlong) return 'mainBarsRunAlong';
  if (m.memberType === 'beam' && !m.hangerEnds) return 'hangerEnds';
  return undefined;
}
export function withChoices(members: MemberInput[], draft: MemberDraft, lang: SiteLanguage) {
  return members.map((m) => {
    const key = missingChoice(m);
    if (!key) return m;
    const value = draft.values['legacy:' + m.id];
    const options =
      key === 'mainBarsRunAlong' ? ['length', 'width'] : ['straight', 'l-both', 'u-both'];
    if (!options.includes(value))
      throw Error(m.label + ' · ' + barText(key === 'mainBarsRunAlong' ? 'confirm' : 'ends', lang));
    return { ...m, [key]: value };
  });
}
export function queriesFor(
  old: Record<string, string> | undefined,
  existing: MemberInput[],
  next: MemberInput[],
  draft: MemberDraft,
  removeId?: string,
) {
  const editId = draft.id || next.find((m) => !existing.some((e) => e.id === m.id))?.id;
  const records = new Map(Object.entries(old ?? {}));
  if (removeId) records.delete(removeId);
  else if (editId) {
    if (draft.query?.trim()) records.set(editId, draft.query.trim());
    else records.delete(editId);
  }
  return Object.fromEntries(records);
}

export function duplicateMark(members: MemberInput[], draft: MemberDraft) {
  const normalize = (s: string) =>
    s
      .trim()
      .toUpperCase()
      .replace(/[-\s]+/g, '');
  return members.some((m) => m.id !== draft.id && normalize(m.label) === normalize(draft.label));
}
