import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import { Icon } from '../../../primitives/Icon.tsx';
import type { MemberProgressResult } from '../memberProgressAdapter.ts';
import { stageMembersSummary } from '../stageProgressHelpers.ts';
import type { WorkspaceTab } from '../types.ts';
import { ev4Strings as ev4 } from './engineerStageStrings.ts';
import { SiteStageDetail } from './SiteStageDetail.tsx';
import type { SiteScheduleItem } from './siteEngineSchemas.ts';
import { addCalendarDays, formatSiteDate } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { stageTemplateFor } from './stageCatalogEngineer.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import { floorLabel } from './stageStrings.ts';

function statusMeta(status: SiteStageRecord['status'], lang: SiteLanguage) {
  if (status === 'done')
    return { label: st.statusDone[lang], icon: 'circle-check', tone: css.badgeDone };
  if (status === 'in-progress')
    return { label: st.statusInProgress[lang], icon: 'route', tone: css.badgeActive };
  if (status === 'blocked')
    return { label: st.statusBlocked[lang], icon: 'triangle-alert', tone: css.badgeBlocked };
  return { label: st.statusNotStarted[lang], icon: 'calendar', tone: css.badgePending };
}

function StageRowBadges({
  stage,
  isHold,
  status,
  stageProg,
  hasLinks,
  lang,
}: {
  stage: SiteStageRecord;
  isHold: boolean;
  status: ReturnType<typeof statusMeta>;
  stageProg: { done: number; count: number; remaining: number } | undefined;
  hasLinks: boolean;
  lang: SiteLanguage;
}) {
  return (
    <div class={css.stageBadgesRow}>
      <span class={status.tone}>
        <Icon name={status.icon} />
        <span>{status.label}</span>
      </span>
      {isHold && (
        <span class={css.badgeHold}>
          <Icon name="shield-check" />
          <span>{st.holdTag[lang]}</span>
        </span>
      )}
      {stage.waitDays !== undefined && (
        <span class={css.badgePending}>
          {st.waitBadgePrefix[lang]}: {stage.waitDays} {s.daysWord[lang]}
        </span>
      )}
      {stageProg && (
        <span class={css.badgePending}>
          {ev4.stageDoneCountFmt(stageProg.done, stageProg.count, stageProg.remaining, lang)}
        </span>
      )}
      {!stageProg && hasLinks && <span class={css.badgePending}>{ev4.notCalculated[lang]}</span>}
    </div>
  );
}

export function StageRowCard({
  stage,
  project,
  memberProgress,
  sched,
  startDate,
  todayIso,
  expanded,
  allStages,
  storeys,
  site,
  lang,
  busy,
  onToggleExpand,
  onPatchStage,
  onUpdateProject,
  onOpenTab,
  onOpenDrawingAt,
  onOpenStage,
}: {
  stage: SiteStageRecord;
  project: ConstructionProject;
  memberProgress: MemberProgressResult;
  sched: SiteScheduleItem | undefined;
  startDate: string;
  todayIso: string;
  expanded: boolean;
  allStages: SiteStageRecord[];
  storeys: number;
  site: SiteManagement;
  lang: SiteLanguage;
  busy: boolean;
  onToggleExpand: () => void;
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onOpenTab: (tab: WorkspaceTab) => void;
  onOpenDrawingAt?: (drawingId: string, memberId?: string) => void;
  onOpenStage: (stageId: string) => void;
}) {
  const meta = stageTemplateFor(stage.templateId, site.role);
  const title = stage.customName ?? (meta ? meta[lang] : stage.templateId);
  const floor = floorLabel(stage.floor, lang);
  const status = statusMeta(stage.status, lang);
  const fStart = sched ? addCalendarDays(startDate, sched.forecastStart) : '';
  const fFinish = sched ? addCalendarDays(startDate, sched.forecastFinish) : '';
  const bFinish = sched ? addCalendarDays(startDate, sched.baselineFinish) : '';
  const lateDays = sched ? Math.max(0, sched.forecastFinish - sched.baselineFinish) : 0;
  const linkedRows = stageMembersSummary(project, stage.id, memberProgress);
  const stageProg = memberProgress.available
    ? memberProgress.output.stages.find((sRow) => sRow.stageId === stage.id)
    : undefined;

  return (
    <article class={css.stageCard} data-stage-id={stage.id}>
      <button
        type="button"
        class={css.stageCardHeader}
        aria-expanded={expanded}
        onClick={onToggleExpand}
      >
        <div class={css.stageHeaderMain}>
          <div class={css.stageTitleRow}>
            <span class={css.stageName}>{title}</span>
            {floor && <span class={css.stageFloorPill}>{floor}</span>}
          </div>
          <p class={css.stageDateLine}>
            {sched ? `${formatSiteDate(fStart, lang)} – ${formatSiteDate(fFinish, lang)} · ` : ''}
            {stage.progressPercent}%
          </p>
          {lateDays > 0 && (
            <p class={css.stageDelayLine}>
              {st.plannedFinishLabel[lang]}: {formatSiteDate(bFinish, lang)} ·{' '}
              {st.forecastFinishLabel[lang]}: {formatSiteDate(fFinish, lang)} ({lateDays}{' '}
              {s.daysLateWord[lang]})
            </p>
          )}
          <StageRowBadges
            stage={stage}
            isHold={Boolean(meta?.hold)}
            status={status}
            stageProg={stageProg}
            hasLinks={linkedRows.length > 0}
            lang={lang}
          />
        </div>
        <span class={css.stageExpandLabel}>
          <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
          <span>{expanded ? st.closeStageToggle[lang] : st.openStageToggle[lang]}</span>
        </span>
      </button>
      {expanded && (
        <SiteStageDetail
          stage={stage}
          project={project}
          memberProgress={memberProgress}
          allStages={allStages}
          storeys={storeys}
          todayIso={todayIso}
          materials={site.materials}
          expenses={site.expenses}
          lang={lang}
          busy={busy}
          onPatchStage={onPatchStage}
          onUpdateProject={onUpdateProject}
          onOpenTab={onOpenTab}
          onOpenDrawingAt={onOpenDrawingAt}
          onOpenStage={onOpenStage}
        />
      )}
    </article>
  );
}
