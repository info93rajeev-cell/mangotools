import type {
  ConstructionProject,
  HomePlanInput,
  SiteManagement,
  SiteStage,
} from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { type MemberProgressResult, runMemberProgress } from '../memberProgressAdapter.ts';
import { currentRevision } from '../projectModel.ts';
import type { WorkspaceTab } from '../types.ts';
import { adjustedPlan } from './extraWork.ts';
import { OpenFaultsTodayCard } from './OpenFaultsTodayCard.tsx';
import { OwnerMemberProgressCard } from './OwnerMemberProgressCard.tsx';
import { TodayAlerts, TodaySnapshotPanel, TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import {
  activeSiteStage,
  type EngineResponse,
  runSiteLedger,
  runSiteSchedule,
} from './siteEngineAdapter.ts';
import type {
  SiteLedgerOutput,
  SiteLedgerStockItem,
  SiteScheduleOutput,
} from './siteEngineSchemas.ts';
import { addCalendarDays, formatSiteDate, localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { type SiteRole, stageTemplateFor } from './stageCatalogEngineer.ts';
import { floorLabel, stagePhaseById, stageTemplateById } from './stageStrings.ts';
import { WeeklyReportModal } from './WeeklyReportModal.tsx';
import { weeklyReportStrings as wr } from './weeklyReportStrings.ts';

interface SiteTodayHomeProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
  onStartPlan: () => void;
  onOpenBackup: () => void;
}

function useTodayEngineData(
  site: SiteManagement | undefined,
  todayIso: string,
  lang: SiteLanguage,
) {
  const [scheduleRes, setScheduleRes] = useState<EngineResponse<SiteScheduleOutput> | null>(null);
  const [ledgerRes, setLedgerRes] = useState<EngineResponse<SiteLedgerOutput> | null>(null);

  useEffect(() => {
    if (!site?.plan) {
      setScheduleRes(null);
      setLedgerRes(null);
      return;
    }
    let active = true;
    void Promise.all([
      runSiteSchedule(site, todayIso, lang),
      runSiteLedger(site, undefined, lang),
    ]).then(([nextSched, nextLedger]) => {
      if (!active) return;
      setScheduleRes(nextSched);
      setLedgerRes(nextLedger);
    });
    return () => {
      active = false;
    };
  }, [site, todayIso, lang]);

  return { scheduleRes, ledgerRes };
}

function stageTitle(stage: SiteStage, lang: SiteLanguage, role: SiteRole): string {
  if (stage.customName) return stage.customName;
  const tpl = stageTemplateFor(stage.templateId, role);
  return tpl ? tpl[lang] : stage.templateId;
}

function lowStockItems(ledger: SiteLedgerOutput | null): SiteLedgerStockItem[] {
  return (ledger?.stock ?? []).filter((item) => {
    const qty = Number(item.inHand);
    return Number.isFinite(qty) && qty <= 0;
  });
}

/** forecastFinish in site-schedule is forecastStart + days. */
export function stageOwnDays(item: { forecastStart: number; forecastFinish: number }): number {
  return Math.max(0, item.forecastFinish - item.forecastStart);
}

function SiteGlossaryCard({ lang }: { lang: SiteLanguage }) {
  return (
    <section class={css.summaryPanel} aria-labelledby="site-glossary-heading">
      <h3 id="site-glossary-heading" class={css.summaryPanelTitle}>
        {pickText(s.glossaryTitle, lang)}
      </h3>
      <ul class={css.glossaryList}>
        <li>{pickText(s.glossaryBbs, lang)}</li>
        <li>{pickText(s.glossaryShuttering, lang)}</li>
        <li>{pickText(s.glossaryWait, lang)}</li>
        <li>{pickText(s.glossaryRevision, lang)}</li>
      </ul>
    </section>
  );
}

function WeeklyReportAction({
  project,
  schedule,
  ledger,
  lang,
}: {
  project: ConstructionProject;
  schedule: SiteScheduleOutput | null;
  ledger: SiteLedgerOutput | null;
  lang: SiteLanguage;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div>
        <Button variant="secondary" icon="file-text" onClick={() => setOpen(true)}>
          {wr.openBtn[lang]}
        </Button>
      </div>
      {open && (
        <WeeklyReportModal
          project={project}
          schedule={schedule}
          ledger={ledger}
          lang={lang}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function SiteTodayHome({
  project,
  lang,
  onOpenTab,
  onStartPlan,
  onOpenBackup,
}: SiteTodayHomeProps) {
  const todayIso = localTodayIso();
  const site = project.site;
  const { scheduleRes, ledgerRes } = useTodayEngineData(site, todayIso, lang);
  const [memberProgress, setMemberProgress] = useState<MemberProgressResult>({
    available: false,
    uncalculatedMemberIds: [],
  });

  useEffect(() => {
    let active = true;
    void runMemberProgress(project).then((res) => {
      if (active) setMemberProgress(res);
    });
    return () => {
      active = false;
    };
  }, [project]);

  const memberCount = currentRevision(project)?.members.length ?? 0;

  if (!site?.plan) {
    return (
      <div class={`${css.todayWrap} no-print`}>
        <TodayAlerts
          project={project}
          lang={lang}
          schedule={null}
          lowStock={[]}
          onOpenTab={onOpenTab}
          onOpenBackup={onOpenBackup}
        />
        <OpenFaultsTodayCard project={project} lang={lang} onOpenTab={onOpenTab} />
        <section class={css.heroStage} aria-labelledby="today-empty-plan">
          <h2 id="today-empty-plan" class={css.heroHeading}>
            {pickText(s.noPlanYetTitle, lang)}
          </h2>
          <p class={css.leadText}>{pickText(s.noPlanYetBody, lang)}</p>
          <Button variant="primary" class={css.primaryCta} onClick={onStartPlan}>
            {pickText(s.setupPlanBtn, lang)}
          </Button>
        </section>
        <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
      </div>
    );
  }

  const schedule = scheduleRes?.ok ? scheduleRes.output : null;
  const ledger = ledgerRes?.ok ? ledgerRes.output : null;
  const lowStock = lowStockItems(ledger);
  return (
    <div class={`${css.todayWrap} no-print`}>
      <TodayAlerts
        project={project}
        lang={lang}
        schedule={schedule}
        lowStock={lowStock}
        onOpenTab={onOpenTab}
        onOpenBackup={onOpenBackup}
      />
      <OpenFaultsTodayCard project={project} lang={lang} onOpenTab={onOpenTab} />
      <CurrentStageHero
        role={site.role}
        plan={site.plan}
        stages={site.stages}
        scheduleRes={scheduleRes}
        lang={lang}
        onOpenTab={onOpenTab}
        onOpenBackup={onOpenBackup}
      />
      <TodaySnapshotPanel
        site={site}
        planBudget={adjustedPlan(site)?.totalBudget}
        ledgerRes={ledgerRes}
        lowStockCount={lowStock.length}
        todayIso={todayIso}
        lang={lang}
        onOpenTab={onOpenTab}
      />
      <WeeklyReportAction project={project} schedule={schedule} ledger={ledger} lang={lang} />
      <OwnerMemberProgressCard
        memberCount={memberCount}
        progressResult={memberProgress}
        lang={lang}
      />
      <SiteGlossaryCard lang={lang} />
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}

function CurrentStageHero({
  plan,
  stages,
  scheduleRes,
  lang,
  onOpenTab,
  onOpenBackup,
  role,
}: {
  role: SiteRole;
  plan: HomePlanInput;
  stages: SiteStage[];
  scheduleRes: EngineResponse<SiteScheduleOutput> | null;
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
  onOpenBackup: () => void;
}) {
  const currentStage = activeSiteStage(stages);
  if (!currentStage) {
    return (
      <section class={css.heroStage} aria-labelledby="today-stage-heading">
        <h2 id="today-stage-heading" class={css.heroHeading}>
          {pickText(s.allStagesDoneTitle, lang)}
        </h2>
        <p class={css.leadText}>{pickText(s.allStagesDoneBody, lang)}</p>
        <div>
          <Button variant="primary" class={css.primaryCta} onClick={onOpenBackup}>
            <Icon name="download" />
            <span>{pickText(s.backupNowBtn, lang)}</span>
          </Button>
        </div>
      </section>
    );
  }
  const meta = stageTemplateById(currentStage.templateId);
  const phase = meta ? stagePhaseById(meta.phase) : undefined;
  const schedule = scheduleRes?.ok ? scheduleRes.output : null;
  const item = schedule?.items.find((entry) => entry.id === currentStage.id);
  const floorText =
    currentStage.floor !== undefined ? ` · ${floorLabel(currentStage.floor, lang)}` : '';
  return (
    <section class={css.heroStage} aria-labelledby="today-stage-heading">
      <div class={css.stageMetaRow}>
        <span class={css.phasePill}>
          <Icon name="route" />
          <span>
            {pickText(s.currentStageTitle, lang)}
            {phase ? ` · ${phase[lang]}` : ''}
            {floorText}
          </span>
        </span>
      </div>
      <h2 id="today-stage-heading" class={css.heroHeading}>
        {stageTitle(currentStage, lang, role)}
      </h2>
      {meta?.hold && (
        <InlineAlert tone="warning" role="note">
          <p>{pickText(s.holdStageWarning, lang)}</p>
        </InlineAlert>
      )}
      {scheduleRes && !scheduleRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{scheduleRes.errorMessage}</p>
        </InlineAlert>
      )}
      {item && schedule && (
        <p class={css.heroDates}>
          {pickText(s.plannedWindowLabel, lang)}:{' '}
          {formatSiteDate(addCalendarDays(plan.startDate, item.forecastStart), lang)} –{' '}
          {formatSiteDate(addCalendarDays(plan.startDate, item.forecastFinish), lang)} ·{' '}
          {pickText(s.stageDaysLabel, lang)}: {stageOwnDays(item)} {pickText(s.daysWord, lang)} ·{' '}
          {pickText(s.totalDaysLabel, lang)}: {schedule.forecastTotalDays}{' '}
          {pickText(s.daysWord, lang)} ({pickText(s.fastestEstimateLabel, lang)})
        </p>
      )}
      <div>
        <Button variant="primary" class={css.primaryCta} onClick={() => onOpenTab('work')}>
          <Icon name="circle-check" />
          <span>{pickText(s.openStageAction, lang)}</span>
        </Button>
      </div>
    </section>
  );
}
