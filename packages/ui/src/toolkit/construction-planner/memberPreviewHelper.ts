import type { ConstructionProject } from '@mangotools/runtime';
import type { MemberDraft, MemberInput } from './memberDraft.ts';
import { memberFields } from './memberFields.ts';
import { currentRevision as activeRevision } from './projectModel.ts';
import { memberSheets } from './sheetSources.ts';

function posNum(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function trackedVal(value: number) {
  return { value, origin: 'typed' as const, confirmedByUser: true };
}

function trackedGrade(value: string) {
  return { value, origin: 'typed' as const, confirmedByUser: true };
}

function beamOrSlabSketch(
  common: {
    id: string;
    label: string;
    count: ReturnType<typeof trackedVal>;
    concreteGrade: ReturnType<typeof trackedGrade>;
    steelGrade: ReturnType<typeof trackedGrade>;
    clearCoverMm: ReturnType<typeof trackedVal>;
    cuttingMethod: { value: 'is2502-method-a'; origin: 'typed'; confirmedByUser: boolean };
  },
  type: 'beam' | 'slab',
  v: Record<string, string>,
): MemberInput {
  if (type === 'beam') {
    return {
      ...common,
      memberType: 'beam',
      lengthMm: trackedVal(posNum(v.lengthMm, 3600)),
      widthMm: trackedVal(posNum(v.widthMm, 230)),
      depthMm: trackedVal(posNum(v.depthMm, 450)),
      topBarDiameterMm: trackedVal(posNum(v.topBarDiameterMm, 16)),
      topBarCount: trackedVal(posNum(v.topBarCount, 2)),
      bottomBarDiameterMm: trackedVal(posNum(v.bottomBarDiameterMm, 16)),
      bottomBarCount: trackedVal(posNum(v.bottomBarCount, 3)),
      stirrupDiameterMm: trackedVal(posNum(v.stirrupDiameterMm, 8)),
      stirrupSpacingMm: trackedVal(posNum(v.stirrupSpacingMm, 150)),
      stirrupHookAngle: trackedVal(135) as {
        value: 90 | 135;
        origin: 'typed';
        confirmedByUser: boolean;
      },
    };
  }
  return {
    ...common,
    memberType: 'slab',
    lengthMm: trackedVal(posNum(v.lengthMm, 4000)),
    widthMm: trackedVal(posNum(v.widthMm, 3500)),
    thicknessMm: trackedVal(posNum(v.thicknessMm, 150)),
    mainBarDiameterMm: trackedVal(posNum(v.mainBarDiameterMm, 10)),
    mainBarSpacingMm: trackedVal(posNum(v.mainBarSpacingMm, 150)),
    distBarDiameterMm: trackedVal(posNum(v.distBarDiameterMm, 8)),
    distBarSpacingMm: trackedVal(posNum(v.distBarSpacingMm, 200)),
  };
}

/** A sketch may show only entered values, so it waits until every needed number is there. */
export function isSketchReady(draft: MemberDraft): boolean {
  return memberFields(draft.type, 'is2502-method-a')
    .filter((field) => field.kind === 'number' && !field.optional && field.key !== 'count')
    .every((field) => {
      const raw = draft.values[field.key]?.trim() ?? '';
      const value = Number(raw);
      return raw !== '' && Number.isFinite(value) && (value > 0 || field.key === 'clearCoverMm');
    });
}

export function draftToSketchInput(draft: MemberDraft): MemberInput {
  const v = draft.values;
  const common = {
    id: draft.id || 'preview-draft',
    label: draft.label || draft.type,
    count: trackedVal(posNum(v.count, 1)),
    concreteGrade: trackedGrade(v.concreteGrade || 'M25'),
    steelGrade: trackedGrade(v.steelGrade || 'Fe 500'),
    clearCoverMm: trackedVal(posNum(v.clearCoverMm, 40)),
    cuttingMethod: {
      value: 'is2502-method-a' as const,
      origin: 'typed' as const,
      confirmedByUser: true,
    },
  };
  if (draft.type === 'footing') {
    return {
      ...common,
      memberType: 'footing',
      lengthMm: trackedVal(posNum(v.lengthMm, 2000)),
      widthMm: trackedVal(posNum(v.widthMm, 1500)),
      depthMm: trackedVal(posNum(v.depthMm, 400)),
      bottomMeshXBarDiameterMm: trackedVal(posNum(v.bottomMeshXBarDiameterMm, 12)),
      bottomMeshXSpacingMm: trackedVal(posNum(v.bottomMeshXSpacingMm, 150)),
      bottomMeshYBarDiameterMm: trackedVal(posNum(v.bottomMeshYBarDiameterMm, 12)),
      bottomMeshYSpacingMm: trackedVal(posNum(v.bottomMeshYSpacingMm, 150)),
    };
  }
  if (draft.type === 'column') {
    return {
      ...common,
      memberType: 'column',
      widthMm: trackedVal(posNum(v.widthMm, 300)),
      depthMm: trackedVal(posNum(v.depthMm, 450)),
      heightMm: trackedVal(posNum(v.heightMm, 3200)),
      mainBarDiameterMm: trackedVal(posNum(v.mainBarDiameterMm, 16)),
      mainBarCount: trackedVal(posNum(v.mainBarCount, 8)),
      tieDiameterMm: trackedVal(posNum(v.tieDiameterMm, 8)),
      tieSpacingMm: trackedVal(posNum(v.tieSpacingMm, 150)),
      tieHookAngle: trackedVal(135) as {
        value: 90 | 135;
        origin: 'typed';
        confirmedByUser: boolean;
      },
    };
  }
  return beamOrSlabSketch(common, draft.type, v);
}

export interface LinkedSheetChip {
  drawingId: string;
  sheetNumber: string;
  title: string;
  markCount: number;
}

export function drawingLinksForMember(
  project: ConstructionProject | null,
  memberId: string | undefined,
  revision = activeRevision(project),
): LinkedSheetChip[] {
  if (!project || !memberId) return [];
  const link = project.memberLinks?.find((l) => l.memberId === memberId);

  const counts = new Map<string, number>();
  for (const m of link?.marks ?? []) {
    counts.set(m.drawingId, (counts.get(m.drawingId) ?? 0) + 1);
  }
  const sheets = revision ? memberSheets(project, revision, memberId) : [];
  for (const s of sheets) if (!counts.has(s.drawingId)) counts.set(s.drawingId, 1);
  const chips: LinkedSheetChip[] = [];
  for (const [drawingId, markCount] of counts) {
    const drawing = project.drawings.find((d) => d.id === drawingId);
    chips.push({
      drawingId,
      sheetNumber:
        sheets.find((s) => s.drawingId === drawingId)?.sheetNumber ||
        drawing?.sheetNumber ||
        drawingId.toUpperCase(),
      title: drawing?.title ?? drawing?.fileName ?? drawingId,
      markCount,
    });
  }
  return chips;
}
