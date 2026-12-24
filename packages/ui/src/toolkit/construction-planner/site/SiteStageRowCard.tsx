import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import { Icon } from '../../../primitives/Icon.tsx';
import type { MemberProgressResult } from '../memberProgressAdapter.ts';
import { stageMembersSummary } from '../stageProgressHelpers.ts';
import type { WorkspaceTab } from '../types.ts';
import { ev4Strings as ev4 } from './engineerStageStrings.ts';
import page from './ownerPage.module.css';
import { SiteStageDetail } from './SiteStageDetail.tsx';
import { readyText } from './StageReadyPanel.tsx';
import type { SiteScheduleItem } from './siteEngineSchemas.ts';
import { addCalendarDays, formatSiteDate } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { stageTemplateFor } from './stageCatalogEngineer.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import flowCss from './stageFlow.module.css';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import { cubeState, type StageReadiness, stageReadiness } from './stageOrder.ts';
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

/** The open state in one word. A waiting row says why it waits in place of "not started, 0%". */
function StateBadge({
  stage,
  ready,
  lang,
}: {
  stage: SiteStageRecord;
  ready: StageReadiness | null;
  lang: SiteLanguage;
}) {
  if (ready)
    return (
      <span class={flowCss.badge} data-ready={ready.state}>
        <Icon name={READY_ICON[ready.state]} />
        <span>{readyText(ready, lang)}</span>
      </span>
    );
  const status = statusMeta(stage.status, lang);
  return (
    <span class={status.tone}>
      <Icon name={status.icon} />
      <span>{status.label}</span>
    </span>
  );
}

const READY_ICON = {
  ready: 'circle-check',
  wait: 'calendar',
  earlier: 'calendar',
  stopped: 'triangle-alert',
} as const;

/** In words on the row people work on now. The other rows carry the shield alone. */
function EngineerCheckBadge({ inWords, lang }: { inWords: boolean; lang: SiteLanguage }) {
  if (!inWords)
    return (
      <span class={flowCss.shield}>
        <Icon name="shield-check" />
        <span class="visually-hidden">{st.holdTag[lang]}</span>
      </span>
    );
  return (
    <span class={css.badgeHold}>
      <Icon name="shield-check" />
      <span>{st.holdTag[lang]}</span>
    </span>
  );
}

function StageRowBadges({
  stage,
  isHold,
  isCurrent,
  ready,
  stageProg,
  hasLinks,
  lang,
}: {
  stage: SiteStageRecord;
  isHold: boolean;
  isCurrent: boolean;
  ready: StageReadiness | null;
  stageProg: { done: number; count: number; remaining: number } | undefined;
  hasLinks: boolean;
  lang: SiteLanguage;
}) {
  // The counted list is one for the house, so the row of one floor must say so.
  const scope = stage.templateId === 'columns' ? fl.countAllColumns : fl.countAllParts;
  return (
    <div class={css.stageBadgesRow}>
      <StateBadge stage={stage} ready={ready} lang={lang} />
      {isHold && stage.status !== 'done' && <EngineerCheckBadge inWords={isCurrent} lang={lang} />}
      {cubeState(stage) === 'low' && (
        <span class={flowCss.badge} data-ready="stopped">
          <Icon name="triangle-alert" />
          <span>{fl.cubeLowShort[lang]}</span>
        </span>
      )}
      {stage.waitDays !== undefined && (
        <span class={css.badgePending}>
          {st.waitBadgePrefix[lang]}: {stage.waitDays} {s.daysWord[lang]}
        </span>
      )}
      {stageProg && (
        <span class={css.badgePending}>
          {stage.floor === undefined
            ? ev4.stageDoneCountFmt(stageProg.done, stageProg.count, stageProg.remaining, lang)
            : `${scope[lang]}: ${stageProg.done}/${stageProg.count}`}
        </span>
      )}
      {!stageProg && hasLinks && <span class={css.badgePending}>{ev4.notCalculated[lang]}</span>}
    </div>
  );
}

interface PlanLineProps {
  sched: SiteScheduleItem | undefined;
  startDate: string;
  lang: SiteLanguage;
}

function plannedDates(sched: SiteScheduleItem | undefined, startDate: string) {
  if (!sched) return null;
  return {
    start: addCalendarDays(startDate, sched.forecastStart),
    finish: addCalendarDays(startDate, sched.forecastFinish),
  };
}

function LateLine({ sched, startDate, lang }: PlanLineProps) {
  const late = sched ? sched.forecastFinish - sched.baselineFinish : 0;
  if (!sched || late <= 0) return null;
  const day = (days: number) => formatSiteDate(addCalendarDays(startDate, days), lang);
  return (
    <p class={css.stageDelayLine}>
      {st.plannedFinishLabel[lang]}: {day(sched.baselineFinish)} · {st.forecastFinishLabel[lang]}:{' '}
      {day(sched.forecastFinish)} ({late} {s.daysLateWord[lang]})
    </p>
  );
}

function DateLine({ sched, startDate, lang, percent }: PlanLineProps & { percent: number | null }) {
  const plan = plannedDates(sched, startDate);
  const dates =
    plan && `${formatSiteDate(plan.start, lang)} – ${formatSiteDate(plan.finish, lang)}`;
  const text = [dates, percent === null ? '' : `${percent}%`].filter(Boolean).join(' · ');
  return text ? <p class={page.muted}>{text}</p> : null;
}

export function StageRowCard({
  stage,
  project,
  memberProgress,
  sched,
  startDate,
  todayIso,
  expanded,
  isCurrent,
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
  /** The row to work on now: the running one, or the next one that can start. */
  isCurrent: boolean;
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
  const running = stage.status === 'in-progress' || stage.status === 'blocked';
  const flow = { stages: allStages, todayIso, wallsCarrySlab: project.buildModel?.wallsCarrySlab };
  const ready = stage.status === 'not-started' ? stageReadiness(stage, flow) : null;
  const linkedRows = stageMembersSummary(project, stage.id, memberProgress);
  const stageProg = memberProgress.available
    ? memberProgress.output.stages.find((sRow) => sRow.stageId === stage.id)
    : undefined;

  return (
    <article
      class={`${css.stageCard} ${running ? flowCss.runningRow : ''}`}
      data-stage-id={stage.id}
      data-running={running || undefined}
    >
      <button
        type="button"
        class={css.stageCardHeader}
        aria-expanded={expanded}
        onClick={onToggleExpand}
      >
        <div class={css.stageHeaderMain}>
          <div class={css.stageTitleRow}>
            <span class={css.stageName}>{title}</span>
            {floor && (
              <span class={css.stageFloorPill} data-floor="">
                {floor}
              </span>
            )}
          </div>
          <LateLine sched={sched} startDate={startDate} lang={lang} />
          <StageRowBadges
            stage={stage}
            isHold={Boolean(meta?.hold)}
            isCurrent={isCurrent}
            ready={ready}
            stageProg={stageProg}
            hasLinks={linkedRows.length > 0}
            lang={lang}
          />
          <DateLine
            {...{ sched, startDate, lang }}
            percent={running ? stage.progressPercent : null}
          />
        </div>
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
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
          dates={plannedDates(sched, startDate)}
        />
      )}
    </article>
  );
}
