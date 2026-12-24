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
import { OwnerMemberProgressCard } from './OwnerMemberProgressCard.tsx';
import page from './ownerPage.module.css';
import { gradedStages } from './pourGrade.ts';
import { SiteIssuesPanel } from './SiteIssuesPanel.tsx';
import { PageHead } from './SitePage.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { type EngineResponse, runSiteLedger, runSiteSchedule } from './siteEngineAdapter.ts';
import type {
  SiteLedgerOutput,
  SiteLedgerStockItem,
  SiteScheduleOutput,
} from './siteEngineSchemas.ts';
import { addCalendarDays, formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { type SiteRole, stageTemplateFor } from './stageCatalogEngineer.ts';
import { activeSiteStage, stageReadiness } from './stageOrder.ts';
import { floorLabel, stagePhaseById, stageTemplateById } from './stageStrings.ts';
import { TodayAttention } from './TodayAttention.tsx';
import { TodayStepsCard, todaySteps } from './TodaySteps.tsx';
import { WeeklyReportModal } from './WeeklyReportModal.tsx';
import { weeklyReportStrings as wr } from './weeklyReportStrings.ts';

interface SiteTodayHomeProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
  onStartPlan: () => void;
  onOpenBackup: () => void;
  busy: boolean;
  onMarkDay: (day: string) => void;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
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
    <details class={page.more}>
      <summary>{pickText(s.glossaryTitle, lang)}</summary>
      <ul class={css.glossaryList}>
        <li>{pickText(s.glossaryPcc, lang)}</li>
        <li>{pickText(s.glossaryFooting, lang)}</li>
        <li>{pickText(s.glossaryPlinth, lang)}</li>
        <li>{pickText(s.glossaryHold, lang)}</li>
        <li>{pickText(s.glossaryShuttering, lang)}</li>
        <li>{pickText(s.glossaryWait, lang)}</li>
        <li>{pickText(s.glossaryRccb, lang)}</li>
        <li>{pickText(s.glossaryMcb, lang)}</li>
        <li>{pickText(s.glossaryEarthing, lang)}</li>
        <li>{pickText(s.glossaryTrap, lang)}</li>
        <li>{pickText(s.glossaryVent, lang)}</li>
        <li>{pickText(s.glossaryChamber, lang)}</li>
        <li>{pickText(s.glossarySunken, lang)}</li>
      </ul>
    </details>
  );
}

function budgetSummary(
  planBudget: string | undefined,
  ledger: SiteLedgerOutput | null,
  lang: SiteLanguage,
): string {
  const spent = ledger ? formatInr(ledger.totalCost) : '—';
  if (planBudget)
    return `${pickText(s.totalSpentWord, lang)} ${spent} / ${pickText(s.budgetWord, lang)} ${formatInr(planBudget)}`;
  return `${spent} ${pickText(s.spentWord, lang)} · ${pickText(s.noBudgetNote, lang)}`;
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
      <Button icon="file-text" onClick={() => setOpen(true)}>
        {wr.openBtn[lang]}
      </Button>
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
  busy,
  onMarkDay,
  onUpdateSite,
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

  const budgetLeft = ledgerRes?.ok ? ledgerRes.output.budgetRemaining : null;
  const attention = (schedule: SiteScheduleOutput | null, lowStock: SiteLedgerStockItem[]) => (
    <TodayAttention
      {...{ project, lang, schedule, lowStock, budgetLeft, onOpenTab, onOpenBackup }}
      {...{ busy, onMarkDay, onUpdateSite }}
    />
  );

  if (!site?.plan) {
    return (
      <div class={`${page.page} no-print`}>
        <section class={css.heroStage} aria-labelledby="today-empty-plan">
          <h2 id="today-empty-plan" class={css.heroHeading}>
            {pickText(s.noPlanYetTitle, lang)}
          </h2>
          <p class={css.leadText}>{pickText(s.noPlanYetBody, lang)}</p>
          <div>
            <Button variant="primary" class={css.primaryCta} onClick={onStartPlan}>
              {pickText(s.setupPlanBtn, lang)}
            </Button>
          </div>
        </section>
        {attention(null, [])}
        <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
      </div>
    );
  }

  const schedule = scheduleRes?.ok ? scheduleRes.output : null;
  const ledger = ledgerRes?.ok ? ledgerRes.output : null;
  const flow = { todayIso, wallsCarrySlab: project.buildModel?.wallsCarrySlab };
  const stages = gradedStages(project);
  const stage = activeSiteStage(stages, flow);
  const steps = todaySteps({
    site,
    stage,
    ready: stage ? stageReadiness(stage, { ...flow, stages }) : undefined,
    today: todayIso,
    parts: project.buildModel?.parts,
    moneyNote: budgetSummary(site.plan.totalBudget, ledger, lang),
    lang,
  });
  return (
    <div class={`${page.page} no-print`}>
      <PageHead
        id="today-heading"
        title={`${pickText(s.tabToday, lang)} · ${formatSiteDate(todayIso, lang)}`}
      >
        <WeeklyReportAction project={project} schedule={schedule} ledger={ledger} lang={lang} />
      </PageHead>
      {ledgerRes && !ledgerRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{ledgerRes.errorMessage}</p>
        </InlineAlert>
      )}
      <div class={page.split}>
        <div class={page.stack}>
          <CurrentStageHero
            role={site.role}
            plan={site.plan}
            currentStage={stage}
            scheduleRes={scheduleRes}
            lang={lang}
            onOpenTab={onOpenTab}
            onOpenBackup={onOpenBackup}
          />
          <TodayStepsCard steps={steps} lang={lang} onOpenTab={onOpenTab} />
        </div>
        <div class={page.stack}>
          {attention(schedule, lowStockItems(ledger))}
          <SiteIssuesPanel
            {...{ site, lang, busy, onUpdateSite }}
            projectId={project.id}
            projectName={project.name}
          />
          <OwnerMemberProgressCard
            memberCount={memberCount}
            progressResult={memberProgress}
            lang={lang}
          />
          <SiteGlossaryCard lang={lang} />
        </div>
      </div>
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}

function CurrentStageHero({
  plan,
  currentStage,
  scheduleRes,
  lang,
  onOpenTab,
  onOpenBackup,
  role,
}: {
  role: SiteRole;
  plan: HomePlanInput;
  currentStage: SiteStage | undefined;
  scheduleRes: EngineResponse<SiteScheduleOutput> | null;
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
  onOpenBackup: () => void;
}) {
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
    <section class={page.card} aria-labelledby="today-stage-heading">
      <div class={page.stageLine}>
        <div>
          <p class={page.eyebrow}>
            {pickText(s.currentStageTitle, lang)}
            {phase ? ` · ${phase[lang]}` : ''}
            {floorText}
          </p>
          <h2 id="today-stage-heading">{stageTitle(currentStage, lang, role)}</h2>
        </div>
        <Button variant="primary" class={css.primaryCta} onClick={() => onOpenTab('work')}>
          {pickText(s.openStageAction, lang)}
        </Button>
      </div>
      {meta?.hold && (
        <p class={page.hold} role="note">
          <Icon name="triangle-alert" />
          <span>
            {pickText(role === 'engineer' ? s.holdStageWarningEngineer : s.holdStageWarning, lang)}
          </span>
        </p>
      )}
      {scheduleRes && !scheduleRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{scheduleRes.errorMessage}</p>
        </InlineAlert>
      )}
      {item && schedule && (
        <p class={page.muted}>
          {pickText(s.plannedWindowLabel, lang)}:{' '}
          {formatSiteDate(addCalendarDays(plan.startDate, item.forecastStart), lang)} –{' '}
          {formatSiteDate(addCalendarDays(plan.startDate, item.forecastFinish), lang)} ·{' '}
          {pickText(s.stageDaysLabel, lang)}: {stageOwnDays(item)} {pickText(s.daysWord, lang)} ·{' '}
          {pickText(s.totalDaysLabel, lang)}: {schedule.forecastTotalDays}{' '}
          {pickText(s.daysWord, lang)} ({pickText(s.fastestEstimateLabel, lang)})
        </p>
      )}
    </section>
  );
}
