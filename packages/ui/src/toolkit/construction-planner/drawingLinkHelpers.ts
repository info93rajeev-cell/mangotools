import type {
  ConstructionProject,
  DrawingMark,
  MemberDoneEntry,
  MemberSiteLink,
  SiteStage,
} from '@mangotools/runtime';
import type { MemberInput } from './memberDraft.ts';
import type { MemberProgressResult } from './memberProgressAdapter.ts';
import { extraMarks } from './sheetSources.ts';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import { stageTemplateById } from './site/stageStrings.ts';
import type { MemberType } from './types.ts';

export type MarkProgressState = 'done' | 'in-progress' | 'remaining';

export function defaultStageForMember(memberType: MemberType, floor = 0): string {
  if (memberType === 'footing') return 'footing';
  if (memberType === 'column') return `columns@${floor}`;
  return `slab-steel@${floor}`;
}

export function normalizeBox(
  a: { x: number; y: number },
  b: { x: number; y: number },
): Pick<DrawingMark, 'x' | 'y' | 'width' | 'height'> {
  const round4 = (n: number) => Math.round(n * 10_000) / 10_000;
  const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
  const left = clamp01(Math.min(a.x, b.x));
  const top = clamp01(Math.min(a.y, b.y));
  const right = clamp01(Math.max(a.x, b.x));
  const bottom = clamp01(Math.max(a.y, b.y));
  const x = Math.min(0.98, round4(left));
  const y = Math.min(0.98, round4(top));
  const width = Math.min(round4(1 - x), Math.max(0.02, round4(right - x)));
  const height = Math.min(round4(1 - y), Math.max(0.02, round4(bottom - y)));
  return { x, y, width, height };
}

export function addMarkToProjectLinks(
  links: MemberSiteLink[],
  memberId: string,
  mark: DrawingMark,
  stageId?: string,
): MemberSiteLink[] {
  const existing = links.find((l) => l.memberId === memberId);
  if (existing) {
    return links.map((l) =>
      l.memberId === memberId
        ? { ...l, stageId: l.stageId ?? stageId, marks: [...l.marks, mark] }
        : l,
    );
  }
  return [...links, { memberId, stageId, marks: [mark], done: [] }];
}

export function appendDoneToProjectLinks(
  links: MemberSiteLink[],
  memberId: string,
  entry: MemberDoneEntry,
  fallbackStageId?: string,
): MemberSiteLink[] {
  const existing = links.find((l) => l.memberId === memberId);
  if (existing) {
    return links.map((l) => (l.memberId === memberId ? { ...l, done: [...l.done, entry] } : l));
  }
  return [...links, { memberId, stageId: fallbackStageId, marks: [], done: [entry] }];
}

export function removeDoneFromProjectLinks(
  links: MemberSiteLink[],
  memberId: string,
  entryId: string,
): MemberSiteLink[] {
  return links.map((l) =>
    l.memberId === memberId ? { ...l, done: l.done.filter((e) => e.id !== entryId) } : l,
  );
}

export function memberProgressInfo(
  member: MemberInput,
  link: MemberSiteLink | undefined,
  progressResult: MemberProgressResult,
): {
  done: number;
  count: number;
  remaining: number;
  calculated: boolean;
  state: MarkProgressState;
} {
  const count = member.count.value;
  if (progressResult.available) {
    const row = progressResult.output.members.find((m) => m.memberId === member.id);
    if (row) {
      const state: MarkProgressState =
        row.done >= row.count ? 'done' : row.done > 0 ? 'in-progress' : 'remaining';
      return {
        done: row.done,
        count: row.count,
        remaining: row.remaining,
        calculated: true,
        state,
      };
    }
  }
  const logged = (link?.done ?? []).reduce((sum, entry) => sum + entry.count, 0);
  const done = Math.min(count, logged);
  const state: MarkProgressState = done >= count ? 'done' : done > 0 ? 'in-progress' : 'remaining';
  return { done, count, remaining: Math.max(0, count - done), calculated: false, state };
}

export function markCountForSheet(project: ConstructionProject | null, drawingId: string): number {
  let total = 0;
  for (const link of project?.memberLinks ?? []) {
    total += link.marks.filter((m) => m.drawingId === drawingId).length;
  }
  return total + (project ? extraMarks(project, drawingId) : 0);
}

export function stageTitleForId(
  stages: SiteStage[],
  stageId: string | undefined,
  lang: SiteLanguage,
): string | null {
  if (!stageId) return null;
  const stage = stages.find((s) => s.id === stageId);
  const tplId = stage?.templateId ?? stageId.split('@')[0];
  const tpl = stageTemplateById(tplId);
  const base = stage?.customName ?? (tpl ? tpl[lang] : stageId);
  const floorPart = stage?.floor ?? (stageId.includes('@') ? Number(stageId.split('@')[1]) : null);
  if (floorPart === null || Number.isNaN(floorPart)) return base;
  const floorText =
    floorPart === 0
      ? lang === 'hi'
        ? 'भूतल (G)'
        : 'Ground'
      : lang === 'hi'
        ? `मंज़िल ${floorPart}`
        : `Floor ${floorPart}`;
  return `${base} · ${floorText}`;
}

export function floorKeyForLink(stageId: string | undefined): string {
  if (!stageId) return 'unassigned';
  if (stageId === 'footing' || stageId.endsWith('@0')) return '0';
  const match = stageId.match(/@(\d+)$/);
  return match ? match[1] : '0';
}

export function memberTypeLabel(type: MemberType, lang: SiteLanguage): string {
  switch (type) {
    case 'footing':
      return engineerText(es.footingsTitle, lang);
    case 'column':
      return engineerText(es.columnsTitle, lang);
    case 'beam':
      return engineerText(es.beamsTitle, lang);
    case 'slab':
      return engineerText(es.slabsTitle, lang);
  }
}

export function memberDimensionSummary(member: MemberInput): { size: string; bars: string } {
  const num = (v: unknown) =>
    typeof v === 'object' && v !== null && 'value' in v
      ? String((v as { value: unknown }).value)
      : '—';
  if (member.memberType === 'footing') {
    const f = member;
    return {
      size: `${num(f.lengthMm)} × ${num(f.widthMm)} × ${num(f.depthMm)} mm`,
      bars: `${num(f.bottomMeshXBarDiameterMm)}/${num(f.bottomMeshYBarDiameterMm)} mm @ ${num(f.bottomMeshXSpacingMm)} mm`,
    };
  }
  if (member.memberType === 'column') {
    const c = member;
    return {
      size: `${num(c.widthMm)} × ${num(c.depthMm)} mm · H ${num(c.heightMm)} mm`,
      bars: `${num(c.mainBarCount)}-${num(c.mainBarDiameterMm)} mm; ${num(c.tieDiameterMm)}@${num(c.tieSpacingMm)} mm`,
    };
  }
  if (member.memberType === 'beam') {
    const b = member;
    return {
      size: `${num(b.widthMm)} × ${num(b.depthMm)} mm · L ${num(b.lengthMm)} mm`,
      bars: `T ${num(b.topBarCount)}-${num(b.topBarDiameterMm)} / B ${num(b.bottomBarCount)}-${num(b.bottomBarDiameterMm)} mm; ${num(b.stirrupDiameterMm)}@${num(b.stirrupSpacingMm)}`,
    };
  }
  const s = member;
  return {
    size: `${num(s.lengthMm)} × ${num(s.widthMm)} × ${num(s.thicknessMm)} mm`,
    bars: `${num(s.mainBarDiameterMm)}@${num(s.mainBarSpacingMm)} mm + ${num(s.distBarDiameterMm)}@${num(s.distBarSpacingMm)} mm`,
  };
}

export function distinctFloorKeys(project: ConstructionProject | null): string[] {
  const keys = new Set<string>();
  for (const s of project?.site?.stages ?? []) {
    if (s.id === 'footing' || s.floor === 0) keys.add('0');
    else if (typeof s.floor === 'number') keys.add(String(s.floor));
  }
  for (const l of project?.memberLinks ?? []) {
    keys.add(floorKeyForLink(l.stageId));
  }
  return Array.from(keys).sort((a, b) => {
    if (a === 'unassigned') return 1;
    if (b === 'unassigned') return -1;
    return Number(a) - Number(b);
  });
}

export interface SheetMarkFilters {
  floor: string;
  type: string;
  state: string;
}

function matchesMarkFilters(
  member: MemberInput,
  link: MemberSiteLink,
  progress: ReturnType<typeof memberProgressInfo>,
  filters: SheetMarkFilters,
): boolean {
  if (filters.floor !== 'all' && floorKeyForLink(link.stageId) !== filters.floor) return false;
  if (filters.type !== 'all' && member.memberType !== filters.type) return false;
  if (filters.state !== 'all' && progress.state !== filters.state) return false;
  return true;
}

export function buildVisibleMarks(
  project: ConstructionProject | null,
  drawingId: string | undefined,
  page: number,
  members: MemberInput[],
  progressResult: MemberProgressResult,
  filters: SheetMarkFilters,
) {
  if (!project || !drawingId) return [];
  const items: Array<{
    key: string;
    memberId: string;
    shortLabel: string;
    fullLabel: string;
    mark: DrawingMark;
    state: MarkProgressState;
  }> = [];
  for (const link of project.memberLinks ?? []) {
    const member = members.find((m) => m.id === link.memberId);
    if (!member) continue;
    const progress = memberProgressInfo(member, link, progressResult);
    if (!matchesMarkFilters(member, link, progress, filters)) continue;
    const shortLabel = member.label.split(/[\s-]/)[0]?.slice(0, 6) || member.label.slice(0, 6);
    link.marks.forEach((mark, index) => {
      if (mark.drawingId !== drawingId || mark.page !== page) return;
      items.push({
        key: `${link.memberId}-${mark.drawingId}-${mark.page}-${index}`,
        memberId: link.memberId,
        shortLabel,
        fullLabel: member.label,
        mark,
        state: progress.state,
      });
    });
  }
  return items;
}
