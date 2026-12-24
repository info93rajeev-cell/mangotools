import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import type { ComponentChildren } from 'preact';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { formatIsoDate } from '../model/modelActions.ts';
import { partFaultStrings as fs } from '../model/partFaultStrings.ts';
import { activeFaultSummary } from '../model/partFaults.ts';
import { partTitle } from '../model/partLabels.ts';
import type { WorkspaceTab } from '../types.ts';
import { needsBackupReminder } from './backupReminder.ts';
import { choiceName } from './ChoicesPanel.tsx';
import { lateChoices } from './choices.ts';
import { cubeReminder, lowCubeText, openLowCubes } from './cubeResult.ts';
import { MissedDaysNotice } from './MissedDaysNotice.tsx';
import { materialName, unitName } from './materialNames.ts';
import css from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { paymentStrings as ps } from './paymentStrings.ts';
import { CURING_DAYS, pourFollowUp } from './pourChecks.ts';
import { gradedStages } from './pourGrade.ts';
import { selectText } from './selectionStrings.ts';
import type { SiteLedgerStockItem, SiteScheduleOutput } from './siteEngineSchemas.ts';
import { addCalendarDays, formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import { openIssues } from './siteIssues.ts';
import { siteStageStrings as st } from './siteStageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import { overrideText, shownOverrides } from './stageStop.ts';

interface AttentionProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  schedule: SiteScheduleOutput | null;
  lowStock: SiteLedgerStockItem[];
  budgetLeft: string | null;
  onOpenTab: (tab: WorkspaceTab) => void;
  onOpenBackup: () => void;
  busy: boolean;
  onMarkDay: (day: string) => void;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
}

function Notice(props: {
  title: string;
  children: ComponentChildren;
  action: string;
  onAction: () => void;
}) {
  return (
    <div class={css.notice}>
      <Icon name="triangle-alert" />
      <div>
        <strong>{props.title}</strong>
        <p>{props.children}</p>
      </div>
      <Button size="sm" onClick={props.onAction}>
        {props.action}
      </Button>
    </div>
  );
}

function FaultNotice({ project, lang, onOpenTab }: AttentionProps) {
  const { count, oldest, oldestDate } = activeFaultSummary(project.buildModel?.faults);
  if (!count || !oldest) return null;
  const part = project.buildModel?.parts.find((item) => item.id === oldest.partId);
  return (
    <Notice
      title={`${fs.todayHeading[lang]}: ${count}`}
      action={fs.openModelBtn[lang]}
      onAction={() => onOpenTab('model-3d')}
    >
      {part ? `${partTitle(part, project.buildModel?.rooms ?? [], lang)} · ` : ''}
      {oldest.description}
      {oldestDate ? ` (${formatIsoDate(oldestDate, lang)})` : ''}
    </Notice>
  );
}

function DelayNotice({ schedule, lang, onOpenTab }: AttentionProps) {
  const late = schedule?.items.some((item) => item.forecastFinish > item.baselineFinish);
  if (!schedule || (!late && schedule.delayDays <= 0)) return null;
  return (
    <Notice
      title={s.lateAlertTitle[lang]}
      action={s.openWorkLink[lang]}
      onAction={() => onOpenTab('work')}
    >
      {schedule.delayDays} {s.daysLateWord[lang]}
    </Notice>
  );
}

/** Skipped engineer checks, curing and cube results: what nobody can put right later. */
function SafetyNotices({ project, lang, onOpenTab }: AttentionProps) {
  const stages = gradedStages(project);
  const role = project.site?.role;
  const skipped = shownOverrides(stages, addCalendarDays(localTodayIso(), -14));
  const { curing, cubes } = pourFollowUp(stages, localTodayIso());
  const open = { action: s.openWorkLink[lang], onAction: () => onOpenTab('work') };
  const low = openLowCubes(stages);
  return (
    <>
      {low.length > 0 && (
        <InlineAlert tone="danger" role="alert">
          <div class={css.stack} data-cube-alert="">
            <strong>{fl.cubeLowTitle[lang]}</strong>
            <p>{low.map((stage) => lowCubeText(stage, lang, role)).join('; ')}</p>
            <div>
              <Button size="sm" onClick={open.onAction}>
                {open.action}
              </Button>
            </div>
          </div>
        </InlineAlert>
      )}
      {skipped.length > 0 && (
        <Notice title={st.overrideShown[lang]} {...open}>
          {skipped.map((stage) => overrideText(stage, lang, role)).join(', ')}
        </Notice>
      )}
      {curing.length > 0 && (
        <Notice title={st.curingNow[lang]} {...open}>
          {curing
            .map(
              ({ stage, day }) =>
                `${stageFullName(stage, lang, role)}: ${st.curingDay[lang]} ${day}/${CURING_DAYS.blended}`,
            )
            .join(', ')}
          . {st.curingRule[lang]}
        </Notice>
      )}
      {cubes.length > 0 && (
        <Notice title={st.cubeDue[lang]} {...open}>
          {cubes.map(({ stage, due }) => cubeReminder(stage, due, lang, role)).join('; ')}
        </Notice>
      )}
    </>
  );
}

/** Every warning in one short list, the most serious first. */
export function TodayAttention(props: AttentionProps) {
  const { project, lang, schedule, lowStock, onOpenTab, onOpenBackup } = props;
  const issues = openIssues(project.site);
  const choices = project.site ? lateChoices(project.site, schedule, localTodayIso()) : [];
  return (
    <section class={css.card} aria-labelledby="today-attention-heading">
      <h3 id="today-attention-heading">
        <CardIcon name="triangle-alert" />
        {pg.attention[lang]}
      </h3>
      <div data-attention="">
        <FaultNotice {...props} />
        {issues.length > 0 && (
          <p class={css.muted}>
            ⚠ {pg.issues[lang]}: {issues.map((issue) => issue.description).join(', ')}
          </p>
        )}
        <SafetyNotices {...props} />
        {project.site && (
          <MissedDaysNotice {...props} site={project.site} today={localTodayIso()} />
        )}
        {lowStock.length > 0 && (
          <Notice
            title={s.stockAlertTitle[lang]}
            action={s.openMaterialsLink[lang]}
            onAction={() => onOpenTab('materials')}
          >
            {lowStock
              .map(
                (item) =>
                  `${materialName(item.material, lang)}: ${item.inHand} ${unitName(item.unit, lang)}`,
              )
              .join(', ')}
          </Notice>
        )}
        {props.budgetLeft?.startsWith('-') && (
          <Notice
            title={ps.overBudget[lang]}
            action={ps.openMoney[lang]}
            onAction={() => onOpenTab('money')}
          >
            {ps.overBudgetBy[lang]} {formatInr(props.budgetLeft.slice(1))}
          </Notice>
        )}
        <DelayNotice {...props} />
        {choices.length > 0 && (
          <Notice
            title={selectText('late', lang)}
            action={selectText('title', lang)}
            onAction={() => onOpenTab('materials')}
          >
            {choices
              .map(({ c, date }) => `${choiceName(c, lang)} · ${formatSiteDate(date, lang)}`)
              .join(', ')}
          </Notice>
        )}
        {needsBackupReminder(project).remind && (
          <Notice
            title={s.backupOverdueTitle[lang]}
            action={s.backupNowBtn[lang]}
            onAction={onOpenBackup}
          >
            {s.backupOverdueBody[lang]}
          </Notice>
        )}
      </div>
    </section>
  );
}
