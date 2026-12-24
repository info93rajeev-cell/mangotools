import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { type MemberProgressResult, runMemberProgress } from '../memberProgressAdapter.ts';
import type { WorkspaceTab } from '../types.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { gradedStages } from './pourGrade.ts';
import { PageHead } from './SitePage.tsx';
import { StageRowCard } from './SiteStageRowCard.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { type EngineResponse, runSiteSchedule } from './siteEngineAdapter.ts';
import type { SiteScheduleOutput } from './siteEngineSchemas.ts';
import { localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { updateOneStage } from './stageActions.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import flowCss from './stageFlow.module.css';
import { stageFlowStrings as fl, stageDraftKey } from './stageFlowStrings.ts';
import { activeSiteStage, floorGroups, inPhaseOrder } from './stageOrder.ts';
import {
  floorLabel,
  STAGE_PHASES,
  type StagePhaseMeta,
  stageTemplateById,
} from './stageStrings.ts';
import { hasFormDraft } from './useFormDraft.ts';

interface SiteStagesViewProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onStartPlan: () => void;
  onOpenTab: (tab: WorkspaceTab) => void;
  onOpenDrawingAt?: (drawingId: string, memberId?: string) => void;
  onOpenBackup: () => void;
}

/** Three or more finished rows at the top are folded, so the running work comes into view. */
function finishedBefore(stages: readonly SiteStageRecord[]): number {
  const open = stages.findIndex((stage) => stage.status !== 'done');
  const done = open < 0 ? 0 : open;
  return done >= 3 ? done : 0;
}

function FinishedFold(props: {
  count: number;
  open: boolean;
  lang: SiteLanguage;
  children: ComponentChildren;
}) {
  if (props.count === 0) return null;
  return (
    <details class={page.fold} open={props.open || undefined}>
      <summary>
        ✓ {pg.finishedEarlier[props.lang]} ({props.count})
      </summary>
      <div class={page.rows}>{props.children}</div>
    </details>
  );
}

function phaseOf(stage: SiteStageRecord | undefined): StagePhaseMeta['id'] {
  return stageTemplateById(stage?.templateId ?? '')?.phase ?? 'prepare';
}

function PhasePicker({
  stages,
  active,
  lang,
  onPick,
}: {
  stages: readonly SiteStageRecord[];
  active: StagePhaseMeta['id'];
  lang: SiteLanguage;
  onPick: (id: StagePhaseMeta['id']) => void;
}) {
  return (
    <nav class={page.phases} aria-label={st.stagesScreenTitle[lang]}>
      {STAGE_PHASES.map((phase, i) => {
        const own = stages.filter((stage) => phaseOf(stage) === phase.id);
        const done = own.filter((stage) => stage.status === 'done').length;
        if (own.length === 0) return null;
        return (
          <button
            key={phase.id}
            type="button"
            data-phase={phase.id}
            data-done={done === own.length || undefined}
            aria-pressed={active === phase.id}
            onClick={() => onPick(phase.id)}
          >
            {i + 1}. {phase[lang]}
            <small>
              {done === own.length ? '✓ ' : ''}
              {done}/{own.length} {pg.done[lang]}
            </small>
          </button>
        );
      })}
    </nav>
  );
}

type RowFor = (stage: SiteStageRecord) => ComponentChildren;

/** One heading for each floor. A phase that has no floors, such as the foundation, has none. */
function FloorGroups({
  stages,
  row,
  lang,
}: {
  stages: SiteStageRecord[];
  row: RowFor;
  lang: SiteLanguage;
}) {
  const groups = floorGroups(stages);
  if (groups.length === 1 && groups[0]?.floor === undefined)
    return <div class={page.rows}>{stages.map(row)}</div>;
  return (
    <>
      {groups.map(({ floor, stages: own }) => (
        <div key={floor ?? 'house'} class={`${page.rows} ${flowCss.floorRows}`}>
          <h3 class={flowCss.floorHead}>
            {floor === undefined ? fl.wholeHouse[lang] : floorLabel(floor, lang)}
          </h3>
          {own.map(row)}
        </div>
      ))}
    </>
  );
}

function PhaseStagesGroup({
  phase,
  stages,
  expandedId,
  lang,
  row,
}: {
  phase: StagePhaseMeta;
  stages: SiteStageRecord[];
  expandedId: string;
  lang: SiteLanguage;
  row: RowFor;
}) {
  if (stages.length === 0) return null;
  const fold = finishedBefore(stages);
  const hasShield = stages.some(
    (stage) => stage.status !== 'done' && stageTemplateById(stage.templateId)?.hold,
  );
  return (
    <section class={page.stack} aria-label={phase[lang]}>
      {hasShield && (
        <p class={flowCss.legend}>
          <span class={flowCss.shield}>
            <Icon name="shield-check" />
          </span>
          {fl.shieldLegend[lang]}
        </p>
      )}
      <FinishedFold
        count={fold}
        open={stages.slice(0, fold).some((x) => x.id === expandedId)}
        lang={lang}
      >
        {stages.slice(0, fold).map(row)}
      </FinishedFold>
      <FloorGroups stages={stages.slice(fold)} row={row} lang={lang} />
    </section>
  );
}

function scrollToStage(id: string) {
  requestAnimationFrame(() =>
    document.querySelector(`[data-stage-id="${id}"]`)?.scrollIntoView({ block: 'start' }),
  );
}

function useSiteStagesState(project: ConstructionProject, todayIso: string, lang: SiteLanguage) {
  const site = project.site;
  const [scheduleRes, setScheduleRes] = useState<EngineResponse<SiteScheduleOutput> | null>(null);
  const [memberProgress, setMemberProgress] = useState<MemberProgressResult>({
    available: false,
    uncalculatedMemberIds: [],
  });
  const activeStage = activeSiteStage(gradedStages(project), {
    todayIso,
    wallsCarrySlab: project.buildModel?.wallsCarrySlab,
  });
  // A stage with an unfinished answer in it is opened again after a look at another tab.
  const firstOpen =
    site?.stages.find((stage) => hasFormDraft(`stop:${stageDraftKey(project.id, stage.id)}`)) ??
    activeStage;
  const [expandedId, setExpandedId] = useState<string>(firstOpen?.id ?? '');
  const [phase, setPhase] = useState<StagePhaseMeta['id'] | null>(
    firstOpen ? phaseOf(firstOpen as SiteStageRecord) : null,
  );

  useEffect(() => {
    if (!expandedId && activeStage?.id) setExpandedId(activeStage.id);
  }, [activeStage?.id, expandedId]);

  useEffect(() => {
    let alive = true;
    void runMemberProgress(project).then((res) => {
      if (alive) setMemberProgress(res);
    });
    return () => {
      alive = false;
    };
  }, [project]);

  useEffect(() => {
    if (!site?.plan) {
      setScheduleRes(null);
      return;
    }
    let alive = true;
    void runSiteSchedule(site, todayIso, lang).then((res) => {
      if (!alive) return;
      setScheduleRes(res);
    });
    return () => {
      alive = false;
    };
  }, [site, todayIso, lang]);

  return { scheduleRes, memberProgress, expandedId, setExpandedId, phase, setPhase, activeStage };
}

export function SiteStagesView({
  project,
  lang,
  busy,
  onUpdateSite,
  onUpdateProject,
  onStartPlan,
  onOpenTab,
  onOpenDrawingAt,
  onOpenBackup,
}: SiteStagesViewProps) {
  const site = project.site;
  const todayIso = localTodayIso();
  const state = useSiteStagesState(project, todayIso, lang);

  if (!site?.plan) {
    return (
      <div class={`${css.todayWrap} no-print`}>
        <section class={css.heroStage}>
          <h2 class={css.heroHeading}>{s.noPlanYetTitle[lang]}</h2>
          <p class={css.leadText}>{st.stagesNoPlanBody[lang]}</p>
          <Button variant="primary" class={css.primaryCta} onClick={onStartPlan}>
            {s.setupPlanBtn[lang]}
          </Button>
        </section>
        <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
      </div>
    );
  }

  const schedule = state.scheduleRes?.ok ? state.scheduleRes.output : null;
  const schedById = new Map((schedule?.items ?? []).map((item) => [item.id, item]));
  const stages = gradedStages(project) as SiteStageRecord[];

  const phaseId = state.phase ?? phaseOf(stages.find((stage) => stage.id === state.expandedId));
  const phase = STAGE_PHASES.find((item) => item.id === phaseId) ?? STAGE_PHASES[0];
  const toggle = (id: string) => {
    state.setPhase(phaseOf(stages.find((stage) => stage.id === id)));
    state.setExpandedId((prev) => (prev === id ? '' : id));
  };
  const row: RowFor = (stage) => (
    <StageRowCard
      key={stage.id}
      stage={stage}
      sched={schedById.get(stage.id)}
      startDate={site.plan?.startDate ?? todayIso}
      expanded={state.expandedId === stage.id}
      isCurrent={state.activeStage?.id === stage.id}
      allStages={stages}
      storeys={site.plan?.storeys ?? 1}
      memberProgress={state.memberProgress}
      {...{ project, todayIso, site, lang, busy, onUpdateProject, onOpenTab, onOpenDrawingAt }}
      onToggleExpand={() => toggle(stage.id)}
      onPatchStage={(updater) =>
        void onUpdateSite((prevSite) => ({
          ...prevSite,
          stages: updateOneStage(prevSite.stages as SiteStageRecord[], stage.id, updater),
        }))
      }
      onOpenStage={(id) => {
        if (state.expandedId !== id) toggle(id);
        scrollToStage(id);
      }}
    />
  );

  return (
    <div class={`${page.page} no-print`}>
      <PageHead
        id="stages-overview-heading"
        title={st.stagesScreenTitle[lang]}
        hint={
          <>
            {pg.workHint[lang]}
            {schedule && (
              <>
                {' '}
                {st.scheduleForecastTotal[lang]}: <strong>{schedule.forecastTotalDays}</strong>{' '}
                {s.daysWord[lang]} ({s.fastestEstimateLabel[lang]})
                {schedule.delayDays > 0 ? ` · ${schedule.delayDays} ${s.daysLateWord[lang]}` : ''}
              </>
            )}
          </>
        }
      />
      {state.scheduleRes && !state.scheduleRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{state.scheduleRes.errorMessage}</p>
        </InlineAlert>
      )}
      <PhasePicker stages={stages} active={phaseId} lang={lang} onPick={state.setPhase} />
      <PhaseStagesGroup
        phase={phase}
        stages={inPhaseOrder(
          stages.filter((item) => phaseOf(item) === phase.id),
          (id) => schedById.get(id)?.forecastStart,
        )}
        expandedId={state.expandedId}
        lang={lang}
        row={row}
      />
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}
