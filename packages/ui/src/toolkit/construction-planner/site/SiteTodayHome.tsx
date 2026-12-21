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
import type { WorkspaceTab } from '../types.ts';
import { TodayAlerts, TodaySnapshotPanel, TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { activeSiteStage, runSiteLedger, runSiteSchedule } from './siteEngineAdapter.ts';
import type {
  SiteLedgerOutput,
  SiteLedgerStockItem,
  SiteScheduleOutput,
} from './siteEngineFixture.ts';
import { addCalendarDays, formatSiteDate, localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { floorLabel, stagePhaseById, stageTemplateById } from './stageStrings.ts';

interface SiteTodayHomeProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
  onStartPlan: () => void;
  onOpenBackup: () => void;
}

function useTodayEngineData(site: SiteManagement | undefined, todayIso: string) {
  const [schedule, setSchedule] = useState<SiteScheduleOutput | null>(null);
  const [ledger, setLedger] = useState<SiteLedgerOutput | null>(null);
  const [fromFixture, setFromFixture] = useState(false);

  useEffect(() => {
    if (!site?.plan) {
      setSchedule(null);
      setLedger(null);
      return;
    }
    let active = true;
    void Promise.all([runSiteSchedule(site, todayIso), runSiteLedger(site)]).then(
      ([schedRes, ledgerRes]) => {
        if (!active) return;
        setSchedule(schedRes.output);
        setLedger(ledgerRes.output);
        setFromFixture(schedRes.source === 'fixture' || ledgerRes.source === 'fixture');
      },
    );
    return () => {
      active = false;
    };
  }, [site, todayIso]);

  return { schedule, ledger, fromFixture };
}

function stageTitle(stage: SiteStage, lang: SiteLanguage): string {
  if (stage.customName) return stage.customName;
  const tpl = stageTemplateById(stage.templateId);
  return tpl ? tpl[lang] : stage.templateId;
}

function lowStockItems(ledger: SiteLedgerOutput | null): SiteLedgerStockItem[] {
  return (ledger?.stock ?? []).filter((item) => {
    const qty = Number(item.inHand);
    return Number.isFinite(qty) && qty <= 0;
  });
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
  const { schedule, ledger, fromFixture } = useTodayEngineData(site, todayIso);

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
      <CurrentStageHero
        plan={site.plan}
        stages={site.stages}
        schedule={schedule}
        fromFixture={fromFixture}
        lang={lang}
        onOpenTab={onOpenTab}
        onOpenBackup={onOpenBackup}
      />
      <TodaySnapshotPanel
        site={site}
        planBudget={site.plan.totalBudget}
        ledger={ledger}
        lowStockCount={lowStock.length}
        todayIso={todayIso}
        lang={lang}
        onOpenTab={onOpenTab}
      />
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}

function CurrentStageHero({
  plan,
  stages,
  schedule,
  fromFixture,
  lang,
  onOpenTab,
  onOpenBackup,
}: {
  plan: HomePlanInput;
  stages: SiteStage[];
  schedule: SiteScheduleOutput | null;
  fromFixture: boolean;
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
  const item = schedule?.items.find((entry) => entry.id === currentStage.id);
  const startIso = item ? addCalendarDays(plan.startDate, item.forecastStart) : plan.startDate;
  const finishIso = item ? addCalendarDays(plan.startDate, item.forecastFinish) : plan.startDate;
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
        {stageTitle(currentStage, lang)}
      </h2>
      {meta?.hold && (
        <InlineAlert tone="warning" role="note">
          <p>{pickText(s.holdStageWarning, lang)}</p>
        </InlineAlert>
      )}
      <p class={css.heroDates}>
        {pickText(s.plannedWindowLabel, lang)}: {formatSiteDate(startIso, lang)} –{' '}
        {formatSiteDate(finishIso, lang)}
        {schedule
          ? ` · ${pickText(s.totalDaysLabel, lang)}: ${schedule.forecastTotalDays} ${pickText(s.daysWord, lang)} (${pickText(s.fastestEstimateLabel, lang)})`
          : ''}
      </p>
      <div>
        <Button variant="primary" class={css.primaryCta} onClick={() => onOpenTab('work')}>
          <Icon name="circle-check" />
          <span>{pickText(s.openStageAction, lang)}</span>
        </Button>
      </div>
      {fromFixture && <p class={css.leadText}>{pickText(s.fixtureHint, lang)}</p>}
    </section>
  );
}
