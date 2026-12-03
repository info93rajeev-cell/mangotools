import type { MemberInput } from './memberDraft.ts';
import { reportStrings as t } from './reportStrings.ts';

export function revisionComment(before: MemberInput[], after: MemberInput[]): string {
  const old = new Map(before.map((member) => [member.id, member]));
  const next = new Map(after.map((member) => [member.id, member]));
  const changes: string[] = [];
  for (const member of after) {
    const previous = old.get(member.id);
    if (!previous) changes.push(`${t.addedAction} ${member.label}`);
    else if (JSON.stringify(previous) !== JSON.stringify(member)) {
      const count =
        previous.count.value === member.count.value
          ? ''
          : `: ${t.countChange} ${previous.count.value} → ${member.count.value}`;
      changes.push(`${t.editedAction} ${member.label}${count}`);
    }
  }
  for (const member of before) {
    if (!next.has(member.id)) changes.push(`${t.removedAction} ${member.label}`);
  }
  return changes.join('; ') || t.recalculated;
}
