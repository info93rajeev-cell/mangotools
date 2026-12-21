import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import type { WorkspaceTab } from '../types.ts';
import { SiteStageDetail } from './SiteStageDetail.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { activeSiteStage, type EngineResponse, runSiteSchedule } from './siteEngineAdapter.ts';
import type { SiteScheduleItem, SiteScheduleOutput } from './siteEngineSchemas.ts';
import { addCalendarDays, formatSiteDate, localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { updateOneStage } from './stageActions.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import {
  floorLabel,
  STAGE_PHASES,
  type StagePhaseMeta,
  stageTemplateById,
} from './stageStrings.ts';

interface SiteStagesViewProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onStartPlan: () => void;
  onOpenTab: (tab: WorkspaceTab) => void;
  onOpenBackup: () => void;
}

function statusMeta(status: SiteStageRecord['status'], lang: SiteLanguage) {
  if (status === 'done')
    return { label: st.statusDone[lang], icon: 'circle-check', tone: css.badgeDone };
  if (status === 'in-progress')
    return { label: st.statusInProgress[lang], icon: 'route', tone: css.badgeActive };
  if (status === 'blocked')
    return { label: st.statusBlocked[lang], icon: 'triangle-alert', tone: css.badgeBlocked };
  return { label: st.statusNotStarted[lang], icon: 'calendar', tone: css.badgePending };
}

function StageRowCard({
  stage,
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
  onOpenTab,
}: {
  stage: SiteStageRecord;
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
  onOpenTab: (tab: WorkspaceTab) => void;
}) {
  const meta = stageTemplateById(stage.templateId);
  const title = stage.customName ?? (meta ? meta[lang] : stage.templateId);
  const floor = floorLabel(stage.floor, lang);
  const status = statusMeta(stage.status, lang);
  const fStart = sched ? addCalendarDays(startDate, sched.forecastStart) : '';
  const fFinish = sched ? addCalendarDays(startDate, sched.forecastFinish) : '';
  const bFinish = sched ? addCalendarDays(startDate, sched.baselineFinish) : '';
  const lateDays = sched ? Math.max(0, sched.forecastFinish - sched.baselineFinish) : 0;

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
          <div class={css.stageBadgesRow}>
            <span class={status.tone}>
              <Icon name={status.icon} />
              <span>{status.label}</span>
            </span>
            {meta?.hold && (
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
          </div>
        </div>
        <span class={css.stageExpandLabel}>
          <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
          <span>{expanded ? st.closeStageToggle[lang] : st.openStageToggle[lang]}</span>
        </span>
      </button>
      {expanded && (
        <SiteStageDetail
          stage={stage}
          allStages={allStages}
          storeys={storeys}
          todayIso={todayIso}
          materials={site.materials}
          expenses={site.expenses}
          lang={lang}
          busy={busy}
          onPatchStage={onPatchStage}
          onOpenTab={onOpenTab}
        />
      )}
    </article>
  );
}

function PhaseStagesGroup({
  phase,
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
  onOpenTab,
}: {
  phase: StagePhaseMeta;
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
  onOpenTab: (tab: WorkspaceTab) => void;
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
            onOpenTab={onOpenTab}
          />
        ))}
      </div>
    </section>
  );
}

function useSiteStagesState(
  site: SiteManagement | undefined,
  todayIso: string,
  lang: SiteLanguage,
) {
  const [scheduleRes, setScheduleRes] = useState<EngineResponse<SiteScheduleOutput> | null>(null);
  const activeStage = activeSiteStage(site?.stages ?? []);
  const [expandedId, setExpandedId] = useState<string>(activeStage?.id ?? '');

  useEffect(() => {
    if (!expandedId && activeStage?.id) setExpandedId(activeStage.id);
  }, [activeStage?.id, expandedId]);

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

  return { scheduleRes, expandedId, setExpandedId };
}

export function SiteStagesView({
  project,
  lang,
  busy,
  onUpdateSite,
  onStartPlan,
  onOpenTab,
  onOpenBackup,
}: SiteStagesViewProps) {
  const site = project.site;
  const todayIso = localTodayIso();
  const state = useSiteStagesState(site, todayIso, lang);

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
            onOpenTab={onOpenTab}
          />
        ))}
      </div>
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}
