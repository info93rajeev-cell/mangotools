import type { ConstructionProject, MemberSiteLink } from '@mangotools/runtime';
import { defaultStageForMember, memberProgressInfo } from './drawingLinkHelpers.ts';
import type { MemberInput } from './memberDraft.ts';
import type { MemberProgressResult } from './memberProgressAdapter.ts';
import { currentRevision } from './projectModel.ts';

export interface StageLinkedMemberRow {
  member: MemberInput;
  link: MemberSiteLink | undefined;
  done: number;
  count: number;
  remaining: number;
  calculated: boolean;
  concreteRemainingM3?: string;
  steelRemainingKg?: string;
}

export function ensureDefaultStageLinks(
  links: MemberSiteLink[],
  members: MemberInput[],
): MemberSiteLink[] {
  const result = links.map((l) => ({ ...l }));
  for (const member of members) {
    const idx = result.findIndex((l) => l.memberId === member.id);
    if (idx >= 0) {
      if (!result[idx].stageId) {
        result[idx] = { ...result[idx], stageId: defaultStageForMember(member.memberType) };
      }
    } else {
      result.push({
        memberId: member.id,
        stageId: defaultStageForMember(member.memberType),
        marks: [],
        done: [],
      });
    }
  }
  return result;
}

export function setMemberStageLink(
  links: MemberSiteLink[],
  member: MemberInput,
  stageId: string | undefined,
): MemberSiteLink[] {
  const idx = links.findIndex((l) => l.memberId === member.id);
  if (idx >= 0) {
    return links.map((l) => (l.memberId === member.id ? { ...l, stageId } : l));
  }
  return [...links, { memberId: member.id, stageId, marks: [], done: [] }];
}

export function stageMembersSummary(
  project: ConstructionProject | null,
  stageId: string,
  progressResult: MemberProgressResult,
): StageLinkedMemberRow[] {
  if (!project) return [];
  const members = currentRevision(project)?.members ?? [];
  const links = project.memberLinks ?? [];
  const rows: StageLinkedMemberRow[] = [];

  for (const member of members) {
    const link = links.find((l) => l.memberId === member.id);
    const effectiveStage = link?.stageId ?? defaultStageForMember(member.memberType);
    if (effectiveStage !== stageId) continue;

    const info = memberProgressInfo(member, link, progressResult);
    const calc = progressResult.available
      ? progressResult.output.members.find((m) => m.memberId === member.id)
      : undefined;
    rows.push({
      member,
      link,
      done: info.done,
      count: info.count,
      remaining: info.remaining,
      calculated: info.calculated,
      concreteRemainingM3: calc?.concreteRemainingM3,
      steelRemainingKg: calc?.steelRemainingKg,
    });
  }
  return rows;
}

export function unfinishedPartsForStage(
  project: ConstructionProject | null,
  stageId: string,
  progressResult: MemberProgressResult,
): StageLinkedMemberRow[] {
  return stageMembersSummary(project, stageId, progressResult).filter((row) => row.remaining > 0);
}
