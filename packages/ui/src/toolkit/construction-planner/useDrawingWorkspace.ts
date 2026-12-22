import type { ConstructionProject, DrawingMark } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import {
  addMarkToProjectLinks,
  appendDoneToProjectLinks,
  buildVisibleMarks,
  defaultStageForMember,
  removeDoneFromProjectLinks,
  type SheetMarkFilters,
} from './drawingLinkHelpers.ts';
import type { MemberInput } from './memberDraft.ts';
import { type MemberProgressResult, runMemberProgress } from './memberProgressAdapter.ts';
import { currentRevision } from './projectModel.ts';
import { type FractionalBox, useDrawingMarking } from './useDrawingMarking.ts';

function buildWorkspaceMutations(
  members: MemberInput[],
  onUpdateProject:
    | ((updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>)
    | undefined,
  setSelectedMemberId: (id: string | null) => void,
) {
  return {
    assignExisting: async (memberId: string, mark: DrawingMark) => {
      if (!onUpdateProject) return;
      const target = members.find((m) => m.id === memberId);
      const fallback = target ? defaultStageForMember(target.memberType) : undefined;
      await onUpdateProject((proj) => ({
        ...proj,
        memberLinks: addMarkToProjectLinks(proj.memberLinks ?? [], memberId, mark, fallback),
      }));
      setSelectedMemberId(memberId);
    },
    logDone: async (memberId: string, count: number, date: string) => {
      if (!onUpdateProject) return;
      const target = members.find((m) => m.id === memberId);
      const fallback = target ? defaultStageForMember(target.memberType) : undefined;
      await onUpdateProject((proj) => ({
        ...proj,
        memberLinks: appendDoneToProjectLinks(
          proj.memberLinks ?? [],
          memberId,
          { id: `d-${crypto.randomUUID().slice(0, 8)}`, date, count },
          fallback,
        ),
      }));
    },
    undoDone: async (memberId: string, entryId: string) => {
      if (!onUpdateProject) return;
      await onUpdateProject((proj) => ({
        ...proj,
        memberLinks: removeDoneFromProjectLinks(proj.memberLinks ?? [], memberId, entryId),
      }));
    },
  };
}

export function useDrawingWorkspace(
  project: ConstructionProject | null,
  drawingId: string | undefined,
  page: number,
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>,
) {
  const [markingMode, setMarkingMode] = useState(false);
  const [pendingBox, setPendingBox] = useState<DrawingMark | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [filters, setFilters] = useState<SheetMarkFilters>({
    floor: 'all',
    type: 'all',
    state: 'all',
  });
  const [progressResult, setProgressResult] = useState<MemberProgressResult>({
    available: false,
    uncalculatedMemberIds: [],
  });

  useEffect(() => {
    let active = true;
    void runMemberProgress(project).then((res) => {
      if (active) setProgressResult(res);
    });
    return () => {
      active = false;
    };
  }, [project]);

  const marking = useDrawingMarking(markingMode, (box: FractionalBox) => {
    if (!drawingId) return;
    setPendingBox({ drawingId, page, ...box });
    setMarkingMode(false);
  });

  const members = currentRevision(project)?.members ?? [];
  const visibleMarks = buildVisibleMarks(
    project,
    drawingId,
    page,
    members,
    progressResult,
    filters,
  );
  const effectiveMemberId =
    selectedMemberId && members.some((m) => m.id === selectedMemberId)
      ? selectedMemberId
      : (visibleMarks[0]?.memberId ?? null);

  return {
    markingMode,
    setMarkingMode,
    pendingBox,
    setPendingBox,
    mobileSheetOpen,
    setMobileSheetOpen,
    filters,
    setFilters,
    progressResult,
    marking,
    members,
    visibleMarks,
    selectedMember: members.find((m) => m.id === effectiveMemberId) ?? null,
    selectedLink: project?.memberLinks?.find((l) => l.memberId === effectiveMemberId),
    resetForSheet: (memberId: string | null = null) => {
      setSelectedMemberId(memberId);
      setMobileSheetOpen(false);
      setMarkingMode(false);
      setPendingBox(null);
    },
    pickMember: (memberId: string) => {
      setSelectedMemberId(memberId);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileSheetOpen(true);
      }
    },
    ...buildWorkspaceMutations(members, onUpdateProject, setSelectedMemberId),
  };
}

export type WorkspaceController = ReturnType<typeof useDrawingWorkspace>;
export type { MemberInput };
