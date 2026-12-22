import type { SiteChoice, SiteManagement } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { addChoice, deadline, lateChoices, removeChoice, setChosen } from './choices.ts';
import { selectText as t } from './selectionStrings.ts';
import { runSiteSchedule } from './siteEngineAdapter.ts';
import type { SiteScheduleOutput } from './siteEngineSchemas.ts';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';

interface Props {
  site: SiteManagement;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>;
}
const kinds = ['tiles', 'taps', 'paint', 'doors'] as const;
function name(c: SiteChoice, lang: SiteLanguage) {
  return [t(c.kind, lang), c.detail].filter(Boolean).join(' · ');
}
function ChoiceForm({ site, busy, lang, onUpdateSite }: Props) {
  const [stageId, stage] = useState(''),
    [error, say] = useState('');
  async function save(form: HTMLFormElement) {
    const data = new FormData(form);
    const days = String(data.get('days') ?? ''),
      date = String(data.get('date') ?? '');
    if (stageId ? !/^\d{1,4}$/.test(days) || !site.plan : !date) return say(t('invalid', lang));
    const item: SiteChoice = {
      id: crypto.randomUUID(),
      kind: data.get('kind') as SiteChoice['kind'],
      detail: String(data.get('detail') ?? '').trim(),
      chosen: false,
      ...(stageId ? { stageId, daysBefore: Number(days) } : { decideBy: date }),
    };
    try {
      await onUpdateSite((s) => addChoice(s, item));
      form.reset();
      stage('');
      say('');
    } catch {
      say(t('error', lang));
    }
  }
  return (
    <form
      class={css.summaryPanel}
      onSubmit={(e) => {
        e.preventDefault();
        void save(e.currentTarget);
      }}
    >
      <label>
        {t('kind', lang)}
        <select name="kind" class={css.inputLarge}>
          {kinds.map((k) => (
            <option value={k} key={k}>
              {t(k, lang)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('detail', lang)}
        <input name="detail" maxLength={180} class={css.inputLarge} />
      </label>
      <label>
        {t('stage', lang)}
        <select
          name="stage"
          class={css.inputLarge}
          value={stageId}
          onChange={(e) => stage(e.currentTarget.value)}
        >
          <option value="">{t('manual', lang)}</option>
          {site.stages.map((s) => (
            <option key={s.id} value={s.id}>
              {stageFullName(s, lang, site.role)}
            </option>
          ))}
        </select>
      </label>
      {stageId ? (
        <label key="days">
          {t('days', lang)}
          <input name="days" required inputMode="numeric" class={css.inputLarge} />
        </label>
      ) : (
        <label key="date">
          {t('date', lang)}
          <input name="date" type="date" required class={css.dateInput} />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>
        {t('add', lang)}
      </Button>
    </form>
  );
}
export function ChoicesPanel(props: Props) {
  const { site, lang, busy, onUpdateSite } = props;
  const [schedule, set] = useState<SiteScheduleOutput | null>(null);
  const [error, say] = useState('');
  useEffect(() => {
    let active = true;
    if (!site.choices?.some((c) => c.stageId)) return;
    void runSiteSchedule(site, localTodayIso(), lang).then((r) => {
      if (active) set(r.ok ? r.output : null);
    });
    return () => {
      active = false;
    };
  }, [site, lang]);
  async function change(fn: (site: SiteManagement) => SiteManagement) {
    try {
      await onUpdateSite(fn);
      say('');
    } catch {
      say(t('error', lang));
    }
  }
  return (
    <details class={css.summaryPanel}>
      <summary class={css.summaryPanelTitle}>{t('title', lang)}</summary>
      {site.choices?.map((c) => {
        const due = deadline(c, site, schedule);
        return (
          <section key={c.id} class={css.summaryPanel}>
            <strong>{name(c, lang)}</strong>
            <span>
              {t('date', lang)} · {due ? formatSiteDate(due, lang) : t('missing', lang)}
            </span>
            {c.chosen && <span>{t('selected', lang)}</span>}
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => void change((s) => setChosen(s, c.id, !c.chosen))}
            >
              {t(c.chosen ? 'undo' : 'done', lang)}
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                if (window.confirm(t('removeAsk', lang))) void change((s) => removeChoice(s, c.id));
              }}
            >
              {t('remove', lang)}
            </Button>
          </section>
        );
      })}
      {error && <p role="alert">{error}</p>}
      <ChoiceForm {...props} />
    </details>
  );
}
export function LateChoices({
  site,
  schedule,
  lang,
  open,
}: {
  site?: SiteManagement;
  schedule: SiteScheduleOutput | null;
  lang: SiteLanguage;
  open: () => void;
}) {
  const late = site ? lateChoices(site, schedule, localTodayIso()) : [];
  if (!late.length) return null;
  return (
    <InlineAlert tone="warning" title={t('late', lang)}>
      {late.map(({ c, date }) => (
        <p key={c.id}>
          {name(c, lang)} · {formatSiteDate(date, lang)}
        </p>
      ))}
      <Button variant="secondary" onClick={open}>
        {t('title', lang)}
      </Button>
    </InlineAlert>
  );
}
