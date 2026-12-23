import type { SiteManagement, SiteStage } from '@mangotools/runtime';
import { Icon } from '../../../primitives/Icon.tsx';
import type { WorkspaceTab } from '../types.ts';
import css from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { stageTemplateById } from './stageStrings.ts';

export interface TodayStep {
  id: 'attendance' | 'checks' | 'material' | 'money';
  tab: WorkspaceTab;
  title: string;
  note: string;
  state: 'next' | 'done' | 'open' | 'optional';
}

function attendanceStep(site: SiteManagement, today: string, lang: SiteLanguage): TodayStep {
  const active = site.workers.filter((worker) => worker.active);
  const base = { id: 'attendance', tab: 'labour' } as const;
  if (!active.length)
    return {
      ...base,
      title: pg.stepAddWorker[lang],
      note: s.noWorkersNote[lang],
      state: 'open',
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
  const ticked = checks.filter((check) => stage.checksDone.includes(check.id)).length;
  return {
    id: 'checks',
    tab: 'work',
    title: pg.stepChecks[lang],
    note: checks.length ? `${ticked}/${checks.length} ${pg.checksDone[lang]}` : pg.noChecks[lang],
    state: checks.length === 0 ? 'optional' : ticked === checks.length ? 'done' : 'open',
  };
}

/** The day's work in order. Only things that must be done are ever marked as next. */
export function todaySteps(opts: {
  site: SiteManagement;
  stage: SiteStage | undefined;
  today: string;
  moneyNote: string;
  lang: SiteLanguage;
}): TodayStep[] {
  const { site, stage, today, moneyNote, lang } = opts;
  const entries = site.materials.filter((entry) => entry.date === today).length;
  const checks = checksStep(stage, lang);
  const steps: TodayStep[] = [
    attendanceStep(site, today, lang),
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
