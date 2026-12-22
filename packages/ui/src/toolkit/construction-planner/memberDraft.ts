import type { ConstructionProject } from '@mangotools/runtime';
import { addBarInputs, readBarInputs } from './barInputs.ts';
import { type MemberField, memberFields } from './memberFields.ts';
import { memberStrings as t } from './memberStrings.ts';
import type { MemberType } from './types.ts';
export type MemberInput = ConstructionProject['revisions'][number]['members'][number];
export interface MemberDraft {
  id: string;
  label: string;
  type: MemberType;
  method: string;
  factor: string;
  confirmed: boolean;
  query?: string;
  values: Record<string, string>;
}
export function emptyMember(type: MemberType = 'footing'): MemberDraft {
  return { id: '', label: '', type, method: '', factor: '', confirmed: false, values: {} };
}
export function draftFromMember(member: MemberInput): MemberDraft {
  const values: Record<string, string> = {};
  for (const [key, field] of Object.entries(member)) {
    if (typeof field === 'object' && field !== null && 'value' in field)
      values[key] = String(field.value);
  }
  readBarInputs(member, values);
  return {
    id: member.id,
    label: member.label,
    type: member.memberType,
    method: member.cuttingMethod.value,
    factor: values.is2502KFactor ?? '',
    confirmed: false,
    values,
  };
}
export function memberFromDraft(draft: MemberDraft, id: string): MemberInput {
  if (!draft.confirmed || !draft.label.trim()) throw new Error(t.required);
  if (!['is2502-method-a', 'site-practice-method-b'].includes(draft.method))
    throw new Error(t.invalidMethod);
  const tracked = (value: string | number) => ({
    value,
    origin: 'typed' as const,
    confirmedByUser: true,
  });
  const result: Record<string, unknown> = {
    id: draft.id || id,
    label: draft.label.trim(),
    memberType: draft.type,
    cuttingMethod: tracked(draft.method),
  };
  if (draft.method === 'is2502-method-a') {
    if (!['2', '3', '4', '6'].includes(draft.factor)) throw new Error(t.invalidMethod);
    result.is2502KFactor = tracked(Number(draft.factor));
  }
  for (const field of memberFields(draft.type, draft.method)) {
    const raw = draft.values[field.key]?.trim() ?? '';
    if (!raw && field.optional) continue;
    result[field.key] = tracked(parseField(field, raw));
  }
  addBarInputs(draft, result);
  // The existing worker operation validates this complete union before calculation or persistence.
  return result as unknown as MemberInput;
}

function parseField(field: MemberField, raw: string): string | number {
  if (!raw) throw new Error(t.required);
  if (field.kind === 'text') return raw;
  const value = Number(raw);
  const zeroAllowed = field.key === 'clearCoverMm' || field.optional;
  if (!Number.isFinite(value) || value < 0 || (!zeroAllowed && value === 0))
    throw new Error(t.positive);
  if (field.key.toLowerCase().includes('count') && !Number.isInteger(value))
    throw new Error(t.positive);
  return value;
}
