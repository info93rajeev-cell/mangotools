import type { SiteStage } from '@mangotools/runtime';
import type { StageLinkedMemberRow } from '../stageProgressHelpers.ts';
import type { StagePartProgress } from './stageParts.ts';

/**
 * What the 3D record says beside the stage and the counted list.
 * ahead: 3D is finished but the stage was never started. mismatch: list and 3D disagree.
 * pending / allDone: 3D and the stage's own state differ. same: nothing to point out.
 */
export type PartsTruth = 'same' | 'ahead' | 'mismatch' | 'pending' | 'allDone';

export function listCount(rows: readonly StageLinkedMemberRow[]) {
  return rows.reduce((sum, row) => ({ done: sum.done + row.done, total: sum.total + row.count }), {
    done: 0,
    total: 0,
  });
}

export function partsTruth(
  stage: Pick<SiteStage, 'status'>,
  parts: StagePartProgress,
  rows: readonly StageLinkedMemberRow[],
): PartsTruth {
  const modelDone = parts.pending.length === 0;
  if (modelDone && stage.status === 'not-started') return 'ahead';
  const list = listCount(rows);
  const listDone = list.done >= list.total;
  if (list.total > 0 && listDone !== modelDone) return 'mismatch';
  if (modelDone === (stage.status === 'done')) return 'same';
  return modelDone ? 'allDone' : 'pending';
}
