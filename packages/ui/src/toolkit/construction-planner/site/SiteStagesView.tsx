import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { type MemberProgressResult, runMemberProgress } from '../memberProgressAdapter.ts';
import type { WorkspaceTab } from '../types.ts';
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
  return (
    <section class={css.phaseGroup} aria-labelledby={`phase-${phase.id}`}>
      <h3 id={`phase-${phase.id}`} class={css.phaseHeading}>
        {phase[lang]}
      </h3>
      <div class={css.phaseStagesList}>
        {stages.map((stage) => (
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
                document
                  .querySelector(`[data-stage-id="${id}"]`)
                  ?.scrollIntoView({ block: 'start' }),
              );
            }}
          />
        ))}
      </div>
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

  return { scheduleRes, memberProgress, expandedId, setExpandedId };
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

  return (
    <div class={`${css.todayWrap} no-print`}>
      <section class={css.stagesSummaryCard} aria-labelledby="stages-overview-heading">
        <h2 id="stages-overview-heading" class={css.heroHeading}>
          {st.stagesScreenTitle[lang]}
        </h2>
        {state.scheduleRes && !state.scheduleRes.ok && (
          <InlineAlert tone="danger" role="alert">
            <p>{state.scheduleRes.errorMessage}</p>
          </InlineAlert>
        )}
        {schedule && (
          <p class={css.heroDates}>
            {st.scheduleBaselineTotal[lang]}: <strong>{schedule.baselineTotalDays}</strong>{' '}
            {s.daysWord[lang]} ({s.fastestEstimateLabel[lang]}) · {st.scheduleForecastTotal[lang]}:{' '}
            <strong>{schedule.forecastTotalDays}</strong> {s.daysWord[lang]}
            {schedule.delayDays > 0 ? ` (${schedule.delayDays} ${s.daysLateWord[lang]})` : ''}
          </p>
        )}
      </section>
      <div class={css.phasePath}>
        {STAGE_PHASES.map((phase) => (
          <PhaseStagesGroup
            key={phase.id}
            phase={phase}
            project={project}
            memberProgress={state.memberProgress}
            stages={stages.filter(
              (stItem) => (stageTemplateById(stItem.templateId)?.phase ?? 'prepare') === phase.id,
            )}
            allStages={stages}
            schedById={schedById}
            startDate={site.plan?.startDate ?? todayIso}
            todayIso={todayIso}
            storeys={site.plan?.storeys ?? 1}
            site={site}
            expandedId={state.expandedId}
            lang={lang}
            busy={busy}
            onToggleId={(id) => state.setExpandedId((prev) => (prev === id ? '' : id))}
            onUpdateSite={onUpdateSite}
            onUpdateProject={onUpdateProject}
            onOpenTab={onOpenTab}
            onOpenDrawingAt={onOpenDrawingAt}
          />
        ))}
      </div>
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}
