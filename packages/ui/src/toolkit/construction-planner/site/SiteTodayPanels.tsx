import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import type { WorkspaceTab } from '../types.ts';
import { needsBackupReminder } from './backupReminder.ts';
import { LateChoices } from './ChoicesPanel.tsx';
import type { EngineResponse } from './siteEngineAdapter.ts';
import type {
  SiteLedgerOutput,
  SiteLedgerStockItem,
  SiteScheduleOutput,
} from './siteEngineSchemas.ts';
import { formatInr } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

function attendanceSummary(site: SiteManagement, todayIso: string, lang: SiteLanguage): string {
  const activeWorkers = site.workers.filter((w) => w.active);
  if (activeWorkers.length === 0) return pickText(s.noWorkersNote, lang);
  const marked = Object.keys(site.attendance[todayIso] ?? {}).length;
  return `${marked}/${activeWorkers.length} ${pickText(s.attendanceMarkedSuffix, lang)}`;
}

function budgetSummary(
  planBudget: string | undefined,
  ledgerRes: EngineResponse<SiteLedgerOutput> | null,
  lang: SiteLanguage,
): string {
  if (!ledgerRes?.ok) {
    return planBudget ? `— / ${formatInr(planBudget)}` : `— · ${pickText(s.noBudgetNote, lang)}`;
  }
  const spent = formatInr(ledgerRes.output.totalCost);
  if (!planBudget)
    return `${spent} ${pickText(s.spentWord, lang)} · ${pickText(s.noBudgetNote, lang)}`;
  return `${spent} / ${formatInr(planBudget)}`;
}

export function TodayAlerts({
  project,
  lang,
  schedule,
  lowStock,
  onOpenTab,
  onOpenBackup,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
  schedule: SiteScheduleOutput | null;
  lowStock: SiteLedgerStockItem[];
  onOpenTab: (tab: WorkspaceTab) => void;
  onOpenBackup: () => void;
}) {
  const backup = needsBackupReminder(project);
  const lateItems = (schedule?.items ?? []).filter(
    (item) => item.forecastFinish > item.baselineFinish,
  );
  const hasDelay = lateItems.length > 0 || (schedule?.delayDays ?? 0) > 0;
  return (
    <>
      <LateChoices
        site={project.site}
        schedule={schedule}
        lang={lang}
        open={() => onOpenTab('materials')}
      />
      {backup.remind && (
        <InlineAlert tone="warning" title={pickText(s.backupOverdueTitle, lang)}>
          <p>{pickText(s.backupOverdueBody, lang)}</p>
          <div>
            <Button variant="secondary" icon="download" onClick={onOpenBackup}>
              {pickText(s.backupNowBtn, lang)}
            </Button>
          </div>
        </InlineAlert>
      )}
      {hasDelay && (
        <InlineAlert tone="warning" title={pickText(s.lateAlertTitle, lang)}>
          <p>
            {schedule?.delayDays ?? 0} {pickText(s.daysLateWord, lang)}
          </p>
          <div>
            <Button variant="secondary" onClick={() => onOpenTab('work')}>
              {pickText(s.openWorkLink, lang)}
            </Button>
          </div>
        </InlineAlert>
      )}
      {lowStock.length > 0 && (
        <InlineAlert tone="warning" title={pickText(s.stockAlertTitle, lang)}>
          <p>{lowStock.map((i) => `${i.material}: ${i.inHand} ${i.unit}`).join(', ')}</p>
          <div>
            <Button variant="secondary" onClick={() => onOpenTab('materials')}>
              {pickText(s.openMaterialsLink, lang)}
            </Button>
          </div>
        </InlineAlert>
      )}
    </>
  );
}

export function TodaySnapshotPanel({
  site,
  planBudget,
  ledgerRes,
  lowStockCount,
  todayIso,
  lang,
  onOpenTab,
}: {
  site: SiteManagement;
  planBudget: string | undefined;
  ledgerRes: EngineResponse<SiteLedgerOutput> | null;
  lowStockCount: number;
  todayIso: string;
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
}) {
  const stockText = !ledgerRes?.ok
    ? '—'
    : lowStockCount > 0
      ? `${lowStockCount} ${pickText(s.stockAlertTitle, lang)}`
      : pickText(s.stockAllOk, lang);
  return (
    <section class={css.summaryPanel} aria-labelledby="today-snapshot-heading">
      <h2 id="today-snapshot-heading" class={css.summaryPanelTitle}>
        {pickText(s.todayOverviewTitle, lang)}
      </h2>
      {ledgerRes && !ledgerRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{ledgerRes.errorMessage}</p>
        </InlineAlert>
      )}
      <button type="button" class={css.summaryRowBtn} onClick={() => onOpenTab('labour')}>
        <span class={css.summaryRowLead}>
          <Icon name="users" />
          <span>{pickText(s.attendanceRowTitle, lang)}</span>
        </span>
        <span class={css.summaryRowValue}>
          <span>{attendanceSummary(site, todayIso, lang)}</span>
          <Icon name="chevron-right" />
        </span>
      </button>
      <button type="button" class={css.summaryRowBtn} onClick={() => onOpenTab('money')}>
        <span class={css.summaryRowLead}>
          <Icon name="coins" />
          <span>{pickText(s.budgetRowTitle, lang)}</span>
        </span>
        <span class={css.summaryRowValue}>
          <span>{budgetSummary(planBudget, ledgerRes, lang)}</span>
          <Icon name="chevron-right" />
        </span>
      </button>
      <button type="button" class={css.summaryRowBtn} onClick={() => onOpenTab('materials')}>
        <span class={css.summaryRowLead}>
          <Icon name="package" />
          <span>{pickText(s.stockRowTitle, lang)}</span>
        </span>
        <span class={css.summaryRowValue}>
          <span>{stockText}</span>
          <Icon name="chevron-right" />
        </span>
      </button>
    </section>
  );
}

export function TrustAndSafetyFooter({
  lang,
  onOpenBackup,
}: {
  lang: SiteLanguage;
  onOpenBackup: () => void;
}) {
  return (
    <section class={css.trustStrip} aria-label={pickText(s.browserSaveTitle, lang)}>
      <div class={css.trustRow}>
        <span class={css.trustText}>
          <Icon name="shield-check" />
          <span>{pickText(s.browserSaveBody, lang)}</span>
        </span>
        <Button variant="secondary" icon="download" onClick={onOpenBackup}>
          {pickText(s.backupNowBtn, lang)}
        </Button>
      </div>
      <p class={css.safetyNote}>{pickText(s.safetyNotice, lang)}</p>
    </section>
  );
}
