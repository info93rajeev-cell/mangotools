import type { MemberDraft, MemberInput } from './memberDraft.ts';
import { emptyMember, memberFromDraft } from './memberDraft.ts';
import { defaultSteelGrade } from './memberValidation.ts';
import type { MemberType } from './types.ts';

export function nextMemberDraft(
  standard: string,
  previous?: MemberDraft,
  type: MemberType = 'footing',
): MemberDraft {
  return {
    ...emptyMember(previous?.type ?? type),
    method: previous?.method ?? '',
    factor: previous?.factor ?? '',
    values: { steelGrade: defaultSteelGrade(standard) },
  };
}
export function editedMembers(
  existing: MemberInput[],
  draft: MemberDraft,
  removeId?: string,
): MemberInput[] {
  if (removeId) return existing.filter((member) => member.id !== removeId);
  const member = memberFromDraft(draft, draft.id || crypto.randomUUID());
  if (!existing.some((item) => item.id === member.id)) return [...existing, member];
  return existing.map((item) => {
    if (item.id !== member.id) return item;
    if (item.dowels && member.memberType === 'column') {
      member.dowels = item.dowels;
      if (item.laps?.dowels) member.laps = { ...member.laps, dowels: item.laps.dowels };
    }
    return member;
  });
}
