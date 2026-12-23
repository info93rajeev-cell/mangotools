import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { type MemberProgressResult, runMemberProgress } from '../memberProgressAdapter.ts';
import type { WorkspaceTab } from '../types.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { PageHead } from './SitePage.tsx';
import { StageRowCard } from './SiteStageRowCard.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { activeSiteStage, type EngineResponse, runSiteSchedule } from './siteEngineAdapter.ts';
import type { SiteScheduleItem, SiteScheduleOutput } from './siteEngineSchemas.ts';
import { localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { updateOneStage } from './stageActions.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import { STAGE_PHASES, type StagePhaseMeta, stageTemplateById } from './stageStrings.ts';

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

function PhaseStagesGroup({
  phase,
  project,
  memberProgress,
  stages,
  allStages,
  schedById,
  startDate,
  todayIso,
  storeys,
  site,
  expandedId,
  lang,
  busy,
  onToggleId,
  onUpdateSite,
  onUpdateProject,
  onOpenTab,
  onOpenDrawingAt,
}: {
  phase: StagePhaseMeta;
  project: ConstructionProject;
  memberProgress: MemberProgressResult;
  stages: SiteStageRecord[];
  allStages: SiteStageRecord[];
  schedById: Map<string, SiteScheduleItem>;
  startDate: string;
  todayIso: string;
  storeys: number;
  site: SiteManagement;
  expandedId: string;
  lang: SiteLanguage;
  busy: boolean;
  onToggleId: (id: string) => void;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onOpenTab: (tab: WorkspaceTab) => void;
  onOpenDrawingAt?: (drawingId: string, memberId?: string) => void;
}) {
  if (stages.length === 0) return null;
  const fold = finishedBefore(stages);
  const row = (stage: SiteStageRecord) => (
    <StageRowCard
      key={stage.id}
      stage={stage}
      project={project}
      memberProgress={memberProgress}
      sched={schedById.get(stage.id)}
      startDate={startDate}
      todayIso={todayIso}
      expanded={expandedId === stage.id}
      allStages={allStages}
      storeys={storeys}
      site={site}
      lang={lang}
      busy={busy}
      onToggleExpand={() => onToggleId(stage.id)}
      onPatchStage={(updater) =>
        void onUpdateSite((prevSite) => ({
          ...prevSite,
          stages: updateOneStage(prevSite.stages as SiteStageRecord[], stage.id, updater),
        }))
      }
      onUpdateProject={onUpdateProject}
      onOpenTab={onOpenTab}
      onOpenDrawingAt={onOpenDrawingAt}
      onOpenStage={(id) => {
        if (expandedId !== id) onToggleId(id);
        requestAnimationFrame(() =>
          document.querySelector(`[data-stage-id="${id}"]`)?.scrollIntoView({ block: 'start' }),
        );
      }}
    />
  );
  return (
    <section class={page.stack} aria-label={phase[lang]}>
      <FinishedFold
        count={fold}
        open={stages.slice(0, fold).some((x) => x.id === expandedId)}
        lang={lang}
      >
        {stages.slice(0, fold).map(row)}
      </FinishedFold>
      <div class={page.rows}>{stages.slice(fold).map(row)}</div>
    </section>
  );
}

function useSiteStagesState(project: ConstructionProject, todayIso: string, lang: SiteLanguage) {
  const site = project.site;
  const [scheduleRes, setScheduleRes] = useState<EngineResponse<SiteScheduleOutput> | null>(null);
  const [memberProgress, setMemberProgress] = useState<MemberProgressResult>({
    available: false,
    uncalculatedMemberIds: [],
  });
  const activeStage = activeSiteStage(site?.stages ?? []);
  const [expandedId, setExpandedId] = useState<string>(activeStage?.id ?? '');
  const [phase, setPhase] = useState<StagePhaseMeta['id'] | null>(
    activeStage ? phaseOf(activeStage as SiteStageRecord) : null,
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

  return { scheduleRes, memberProgress, expandedId, setExpandedId, phase, setPhase };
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
  const stages = site.stages as SiteStageRecord[];

  const phaseId = state.phase ?? phaseOf(stages.find((stage) => stage.id === state.expandedId));
  const phase = STAGE_PHASES.find((item) => item.id === phaseId) ?? STAGE_PHASES[0];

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
        project={project}
        memberProgress={state.memberProgress}
        stages={stages.filter((stItem) => phaseOf(stItem) === phase.id)}
        allStages={stages}
        schedById={schedById}
        startDate={site.plan?.startDate ?? todayIso}
        todayIso={todayIso}
        storeys={site.plan?.storeys ?? 1}
        site={site}
        expandedId={state.expandedId}
        lang={lang}
        busy={busy}
        onToggleId={(id) => {
          state.setPhase(phaseOf(stages.find((stage) => stage.id === id)));
          state.setExpandedId((prev) => (prev === id ? '' : id));
        }}
        onUpdateSite={onUpdateSite}
        onUpdateProject={onUpdateProject}
        onOpenTab={onOpenTab}
        onOpenDrawingAt={onOpenDrawingAt}
      />
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}
