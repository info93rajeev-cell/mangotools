import {
  BUILD_PART_STEPS,
  type BuildPart,
  type SiteManagement,
  type SiteStage,
} from '@mangotools/runtime';
import { Icon } from '../../../primitives/Icon.tsx';
import type { WorkspaceTab } from '../types.ts';
import css from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { isTicked } from './stageChecks.ts';
import { stageTemplateById } from './stageStrings.ts';

export interface TodayStep {
  id: 'start' | 'attendance' | 'planned' | 'checks' | 'material' | 'money';
  tab: WorkspaceTab;
  title: string;
  note: string;
  state: 'next' | 'done' | 'open' | 'optional';
}

/** Until the work is started nothing else on the page can move. */
function startStep(stage: SiteStage | undefined, lang: SiteLanguage): TodayStep[] {
  if (stage?.status !== 'not-started') return [];
  const name = stage.customName ?? stageTemplateById(stage.templateId)?.[lang] ?? '';
  return [{ id: 'start', tab: 'work', title: pg.stepStart[lang], note: name, state: 'open' }];
}

function plannedStep(parts: readonly BuildPart[], today: string, lang: SiteLanguage): TodayStep[] {
  const due = parts.filter(
    (part) =>
      part.plannedFor &&
      part.plannedFor <= today &&
      part.log.length < BUILD_PART_STEPS[part.kind].length,
  );
  if (!due.length) return [];
  const missed = due.filter((part) => (part.plannedFor ?? '') < today).length;
  const marks = due.slice(0, 3).map((part) => part.mark);
  const more = due.length > 3 ? ` +${due.length - 3}` : '';
  const late = missed ? ` · ${missed} ${pg.plannedMissed[lang]}` : '';
  const note = `${marks.join(', ')}${more}${late}`;
  return [{ id: 'planned', tab: 'model-3d', title: pg.stepPlanned[lang], note, state: 'open' }];
}

function attendanceStep(
  site: SiteManagement,
  today: string,
  lang: SiteLanguage,
  needsWorkers: boolean,
): TodayStep {
  const active = site.workers.filter((worker) => worker.active);
  const base = { id: 'attendance', tab: 'labour' } as const;
  if (!active.length)
    return {
      ...base,
      title: pg.stepAddWorker[lang],
      note: needsWorkers ? s.noWorkersNote[lang] : pg.addWorkerLater[lang],
      state: needsWorkers ? 'open' : 'optional',
    };
  const book = site.attendance[today] ?? {};
  const marked = active.filter((worker) => book[worker.id]).length;
  return {
    ...base,
    title: pg.stepAttendance[lang],
    note: `${marked}/${active.length} ${s.attendanceMarkedSuffix[lang]}`,
    state: marked === active.length ? 'done' : 'open',
  };
}

function checksStep(stage: SiteStage | undefined, lang: SiteLanguage): TodayStep | null {
  if (!stage) return null;
  const checks = stageTemplateById(stage.templateId)?.checks ?? [];
  const ticked = checks.filter((check) => isTicked(stage.checksDone, check.id)).length;
  const ready = stage.status !== 'not-started' && checks.length > 0 && ticked === checks.length;
  return {
    id: 'checks',
    tab: 'work',
    title: ready ? pg.stepFinish[lang] : pg.stepChecks[lang],
    note: checks.length ? `${ticked}/${checks.length} ${pg.checksDone[lang]}` : pg.noChecks[lang],
    state: checks.length === 0 ? 'optional' : ticked === checks.length && !ready ? 'done' : 'open',
  };
}

/** The day's work in order. Only things that must be done are ever marked as next. */
export function todaySteps(opts: {
  site: SiteManagement;
  stage: SiteStage | undefined;
  today: string;
  moneyNote: string;
  parts?: readonly BuildPart[];
  lang: SiteLanguage;
}): TodayStep[] {
  const { site, stage, today, moneyNote, lang } = opts;
  const entries = site.materials.filter((entry) => entry.date === today).length;
  const checks = checksStep(stage, lang);
  const phase = stage && stageTemplateById(stage.templateId)?.phase;
  const steps: TodayStep[] = [
    ...startStep(stage, lang),
    attendanceStep(site, today, lang, phase !== 'prepare'),
    ...plannedStep(opts.parts ?? [], today, lang),
    ...(checks ? [checks] : []),
    {
      id: 'material',
      tab: 'materials',
      title: pg.stepMaterial[lang],
      note: entries ? `${entries} ${pg.entriesToday[lang]}` : pg.nothingToday[lang],
      state: entries ? 'done' : 'optional',
    },
    {
      id: 'money',
      tab: 'money',
      title: pg.stepMoney[lang],
      note: moneyNote,
      state: 'optional',
    },
  ];
  const next = steps.findIndex((step) => step.state === 'open');
  return steps.map((step, i) => (i === next ? { ...step, state: 'next' } : step));
}

export function TodayStepsCard({
  steps,
  lang,
  onOpenTab,
}: {
  steps: readonly TodayStep[];
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
}) {
  const end = { next: pg.doNow, done: pg.done, optional: pg.ifAny, open: null };
  return (
    <section class={css.card} aria-labelledby="today-steps-heading">
      <div>
        <h3 id="today-steps-heading">{pg.todayHeading[lang]}</h3>
        <p class={css.muted}>{pg.todayOrder[lang]}</p>
      </div>
      <ol class={css.steps}>
        {steps.map((step, i) => (
          <li key={step.id}>
            <button
              type="button"
              class={css.step}
              data-state={step.state}
              data-today-step={step.id}
              onClick={() => onOpenTab(step.tab)}
            >
              <span class={css.stepMark}>
                {step.state === 'done' ? <Icon name="check" /> : i + 1}
              </span>
              <span>
                <strong>{step.title}</strong>
                <small>{step.note}</small>
              </span>
              <span class={css.stepEnd}>
                {end[step.state]?.[lang]}
                <Icon name="chevron-right" />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
