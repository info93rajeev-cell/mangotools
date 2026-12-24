import { barError } from './barInputs.ts';
import { barText } from './barStrings.ts';
import { type CutKey, cutText } from './cutStrings.ts';
import type { MemberDraft } from './memberDraft.ts';
import { type MemberField, memberFields } from './memberFields.ts';
import { memberStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export interface MemberNotice {
  key: string;
  message: string;
}
export function defaultSteelGrade(standard: string): string {
  return standard.match(/Fe\s*(415D?|500D?|550D?|600)/)?.[0].replace(/\s/g, '') ?? '';
}

export function validateMemberDraft(draft: MemberDraft, lang: SiteLanguage = 'en'): MemberNotice[] {
  const errors: MemberNotice[] = [];
  if (!draft.label.trim()) errors.push({ key: 'label', message: memberStr('fieldRequired', lang) });
  if (!draft.method) errors.push({ key: 'method', message: memberStr('invalidMethod', lang) });
  if (draft.method === 'is2502-method-a' && !['2', '3', '4', '6'].includes(draft.factor))
    errors.push({ key: 'factor', message: memberStr('invalidMethod', lang) });
  for (const field of memberFields(draft.type, draft.method)) {
    const message = fieldError(field, draft.values[field.key]?.trim() ?? '', lang);
    if (message) errors.push({ key: field.key, message });
  }
  const issue = barError(draft);
  if (issue) errors.push({ key: 'bar-review', message: barText(issue, lang) });
  return errors;
}

export function memberWarnings(draft: MemberDraft, lang: SiteLanguage = 'en'): MemberNotice[] {
  const warnings: MemberNotice[] = [];
  const cover = Number(draft.values.clearCoverMm);
  if (draft.values.clearCoverMm && (cover < 15 || cover > 75))
    warnings.push({ key: 'clearCoverMm', message: memberStr('coverWarning', lang) });
  if (Number(draft.values.count) > 500)
    warnings.push({ key: 'count', message: memberStr('countWarning', lang) });
  for (const [key, dimension] of spacingAxes(draft)) {
    if (
      Number(draft.values[key]) > Number(draft.values[dimension]) - 2 * cover &&
      Number(draft.values[dimension]) > 0
    )
      warnings.push({ key, message: memberStr('spacingWarning', lang) });
  }
  const alongLength = draft.values.mainBarsRunAlong === 'length';
  const axis = alongLength ? 'lengthMm' : 'widthMm';
  const across = alongLength ? 'widthMm' : 'lengthMm';
  if (draft.type === 'slab' && Number(draft.values[axis]) > Number(draft.values[across] || NaN))
    warnings.push({
      key: axis,
      message: draft.values.mainBarsRunAlong ? barText('long', lang) : barText('confirm', lang),
    });
  return byField([...warnings, ...codeLimitWarnings(draft, lang)]);
}
function byField(notices: MemberNotice[]) {
  const messages = new Map<string, string>();
  for (const w of notices) {
    const prior = messages.get(w.key);
    messages.set(w.key, prior ? [prior, w.message].join(' ') : w.message);
  }
  return Array.from(messages, ([key, message]) => ({ key, message }));
}

function spacingAxes(draft: MemberDraft): [string, string][] {
  if (draft.type === 'footing')
    return [
      ['bottomMeshXSpacingMm', 'widthMm'],
      ['bottomMeshYSpacingMm', 'lengthMm'],
    ];
  if (draft.type === 'column') return [['tieSpacingMm', 'heightMm']];
  if (draft.type === 'beam') return [['stirrupSpacingMm', 'lengthMm']];
  if (draft.values.mainBarsRunAlong === 'length')
    return [
      ['mainBarSpacingMm', 'widthMm'],
      ['distBarSpacingMm', 'lengthMm'],
    ];
  return [
    ['mainBarSpacingMm', 'lengthMm'],
    ['distBarSpacingMm', 'widthMm'],
  ];
}

function fieldError(field: MemberField, raw: string, lang: SiteLanguage): string {
  if (!raw) return field.optional ? '' : memberStr('fieldRequired', lang);
  if (field.kind === 'text') return '';
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return memberStr('positive', lang);
  if (!field.optional && field.key !== 'clearCoverMm' && value === 0)
    return memberStr('positive', lang);
  if (field.key.toLowerCase().includes('count') && !Number.isInteger(value))
    return memberStr('positive', lang);
  return '';
}

/** IS 456 cl. 6.1.2 and 26.3.3: warnings only, because the drawing and the engineer decide. */
function codeLimitWarnings(draft: MemberDraft, lang: SiteLanguage): MemberNotice[] {
  const value = (key: string) => Number(draft.values[key]);
  const out: MemberNotice[] = [];
  const grade = Number(/^M\s*(\d+)/i.exec(draft.values.concreteGrade ?? '')?.[1]);
  if (grade < 20) out.push({ key: 'concreteGrade', message: barText('belowMin', lang) });
  const wide = (key: string, limit: number) => {
    if (limit > 0 && value(key) > limit) out.push({ key, message: barText('aboveMax', lang) });
  };
  if (draft.type === 'slab') {
    const depth = value('thicknessMm') - value('clearCoverMm');
    if (value('thicknessMm') < 100)
      out.push({ key: 'thicknessMm', message: barText('belowMin', lang) });
    wide('mainBarSpacingMm', Math.min(3 * depth, 300));
    wide('distBarSpacingMm', Math.min(5 * depth, 450));
  }
  const warn = (key: string, label: CutKey, n?: number) =>
    out.push({ key, message: cutText(label, lang, n) });
  const cover = value('clearCoverMm');
  if (draft.type === 'footing') {
    if (cover < 50) warn('clearCoverMm', 'footCover');
    if (value('depthMm') < 150) warn('depthMm', 'edge');
    const mesh = ['bottomMeshXSpacingMm', 'bottomMeshYSpacingMm'].find((k) => value(k) > 0);
    if (mesh) warn(mesh, 'mesh');
  }
  if (draft.type === 'column') columnWarnings(value, warn);
  if (draft.type === 'beam') beamWarnings(value, warn);
  return out;
}
function beamWarnings(value: (key: string) => number, warn: (key: string, label: CutKey) => void) {
  const d =
    value('depthMm') -
    value('clearCoverMm') -
    value('stirrupDiameterMm') -
    value('bottomBarDiameterMm') / 2;
  if (value('stirrupSpacingMm') > 300 || value('stirrupSpacingMm') > 0.75 * d)
    warn('stirrupSpacingMm', 'stirrups');
}
function columnWarnings(
  value: (key: string) => number,
  warn: (key: string, label: CutKey, n?: number) => void,
) {
  const width = value('widthMm'),
    depth = value('depthMm'),
    dia = value('mainBarDiameterMm'),
    n = value('mainBarCount');
  const side = Math.min(width, depth);
  const cover = side <= 200 && dia <= 12 ? 25 : 40;
  if (value('clearCoverMm') < cover) warn('clearCoverMm', 'cover', cover);
  if (n < 4) warn('mainBarCount', 'bars');
  if (dia < 12) warn('mainBarDiameterMm', 'diameter');
  if ((n * Math.PI * dia * dia) / 4 < 0.008 * width * depth) warn('mainBarCount', 'area');
  const pitch = Math.min(side, Number.isFinite(dia) ? 16 * dia : 300, 300);
  if (value('tieSpacingMm') > pitch) warn('tieSpacingMm', 'ties', pitch);
}
