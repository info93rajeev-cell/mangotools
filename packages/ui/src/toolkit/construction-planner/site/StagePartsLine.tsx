import type { ConstructionProject } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import type { StageLinkedMemberRow } from '../stageProgressHelpers.ts';
import type { WorkspaceTab } from '../types.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { listCount, partsTruth } from './partsTruth.ts';
import type { SiteLanguage } from './siteStrings.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import { stagePartProgress } from './stageParts.ts';

/** The 3D record beside the stage, so the two can never disagree without anybody seeing it. */
export function StagePartsLine({
  stage,
  project,
  rows,
  lang,
  onOpenTab,
}: {
  stage: SiteStageRecord;
  project: ConstructionProject | null;
  /** The counted list, which covers the whole house and not only this floor. */
  rows: readonly StageLinkedMemberRow[];
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
}) {
  const parts = stagePartProgress(project, stage);
  if (!parts) return null;
  const model = `${parts.total - parts.pending.length}/${parts.total}`;
  const list = listCount(rows);
  const truth = partsTruth(stage, parts, rows);
  const advice = {
    same: '',
    ahead: fl.modelAhead[lang],
    mismatch: fl.countMismatchFmt(`${list.done}/${list.total}`, model, lang),
    pending: pg.in3dPending[lang],
    allDone: pg.in3dAllDone[lang],
  }[truth];
  return (
    <p class={page.payLine} data-stage-parts={truth === 'same' ? 'same' : 'differs'}>
      <span>
        {pg.in3d[lang]}: {model}
        {advice && ` · ${advice}`}
      </span>
      <Button size="sm" onClick={() => onOpenTab('model-3d')}>
        {pg.open3d[lang]}
      </Button>
    </p>
  );
}
