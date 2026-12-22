import type { MemberDraft } from './memberDraft.ts';
import { type MemberField, memberFields } from './memberFields.ts';
import { memberStrings as t } from './memberStrings.ts';

export interface MemberNotice {
  key: string;
  message: string;
}
export function defaultSteelGrade(standard: string): string {
  return standard.match(/Fe\s*(415D?|500D?|550D?|600)/)?.[0].replace(/\s/g, '') ?? '';
}

export function validateMemberDraft(draft: MemberDraft): MemberNotice[] {
  const errors: MemberNotice[] = [];
  if (!draft.label.trim()) errors.push({ key: 'label', message: t.fieldRequired });
  if (!draft.method) errors.push({ key: 'method', message: t.invalidMethod });
  if (draft.method === 'is2502-method-a' && !['2', '3', '4', '6'].includes(draft.factor))
    errors.push({ key: 'factor', message: t.invalidMethod });
  for (const field of memberFields(draft.type, draft.method)) {
    const message = fieldError(field, draft.values[field.key]?.trim() ?? '');
    if (message) errors.push({ key: field.key, message });
  }
  return errors;
}

export function memberWarnings(draft: MemberDraft): MemberNotice[] {
  const warnings: MemberNotice[] = [];
  const cover = Number(draft.values.clearCoverMm);
  if (draft.values.clearCoverMm && (cover < 15 || cover > 75))
    warnings.push({ key: 'clearCoverMm', message: t.coverWarning });
  if (Number(draft.values.count) > 500) warnings.push({ key: 'count', message: t.countWarning });
  for (const [key, dimension] of spacingAxes(draft)) {
    if (
      Number(draft.values[key]) > Number(draft.values[dimension]) - 2 * cover &&
      Number(draft.values[dimension]) > 0
    )
      warnings.push({ key, message: t.spacingWarning });
  }
  if (draft.type === 'slab' && Number(draft.values.widthMm) > Number(draft.values.lengthMm || NaN))
    warnings.push({ key: 'widthMm', message: t.slabMainLongWarning });
  return warnings;
}

function spacingAxes(draft: MemberDraft): [string, string][] {
  if (draft.type === 'footing')
    return [
      ['bottomMeshXSpacingMm', 'widthMm'],
      ['bottomMeshYSpacingMm', 'lengthMm'],
    ];
  if (draft.type === 'column') return [['tieSpacingMm', 'heightMm']];
  if (draft.type === 'beam') return [['stirrupSpacingMm', 'lengthMm']];
  return [
    ['mainBarSpacingMm', 'lengthMm'],
    ['distBarSpacingMm', 'widthMm'],
  ];
}

function fieldError(field: MemberField, raw: string): string {
  if (!raw) return field.optional ? '' : t.fieldRequired;
  if (field.kind === 'text') return '';
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return t.positive;
  if (!field.optional && field.key !== 'clearCoverMm' && value === 0) return t.positive;
  if (field.key.toLowerCase().includes('count') && !Number.isInteger(value)) return t.positive;
  return '';
}
