import type {
  AttendanceMark,
  AttendanceStatus,
  SiteManagement,
  SiteWorker,
} from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField } from '../../../primitives/inputs.tsx';
import { sameName } from './entryEdit.ts';
import {
  clearWorkerMark,
  markAllUnmarkedPresent,
  type OvertimeProblem,
  overtimeProblem,
  setWorkerAttendanceStatus,
  updateWorkerOvertime,
  workersVisibleOnDate,
} from './labourActions.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { useSay } from './SavedNotice.tsx';
import { savedLine } from './savedLine.ts';
import type { SiteLedgerUnpricedOvertime } from './siteEngineSchemas.ts';
import { addCalendarDays, formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';

function OvertimeInlineEditor({
  worker,
  mark,
  lang,
  busy,
  onSaveOvertime,
}: {
  worker: SiteWorker;
  mark: AttendanceMark | undefined;
  lang: SiteLanguage;
  busy: boolean;
  onSaveOvertime: (hours: string, rate: string) => void;
}) {
  const [problem, setProblem] = useState<OvertimeProblem | null>(null);
  const [hours, setHours] = useState(mark?.overtimeHours ?? '');
  const [rate, setRate] = useState(mark?.overtimeRatePerHour ?? '');
  const save = () => {
    const found = overtimeProblem(mark, hours, rate);
    setProblem(found);
    if (!found) onSaveOvertime(hours, rate);
  };

  return (
    <div class={css.overtimeBox}>
      <div class={css.stageInputsGrid}>
        <Field id={`ot-hrs-${worker.id}`} label={lb.overtimeHoursLabel[lang]}>
          <NumberField
            id={`ot-hrs-${worker.id}`}
            value={hours}
            placeholder="2"
            onValue={setHours}
          />
        </Field>
        <Field id={`ot-rate-${worker.id}`} label={lb.overtimeRateLabel[lang]}>
          <NumberField
            id={`ot-rate-${worker.id}`}
            prefix="₹"
            value={rate}
            placeholder="150"
            onValue={setRate}
          />
        </Field>
      </div>
      {problem && (
        <InlineAlert tone="danger" role="alert">
          <p>{lb.overtimeProblems[problem][lang]}</p>
        </InlineAlert>
      )}
      <div>
        <Button variant="secondary" disabled={busy} onClick={save}>
          {lb.saveOvertimeBtn[lang]}
        </Button>
      </div>
    </div>
  );
}

function WorkerAttendanceRow({
  phone,
  worker,
  mark,
  lang,
  busy,
  onSelectStatus,
  onSaveOvertime,
}: {
  worker: SiteWorker;
  /** Shown only when another worker has the same name. */
  phone?: string | undefined;
  mark: AttendanceMark | undefined;
  lang: SiteLanguage;
  busy: boolean;
  onSelectStatus: (status: AttendanceStatus) => void;
  onSaveOvertime: (hours: string, rate: string) => void;
}) {
  const [otOpen, setOtOpen] = useState(false);
  const shownWage = mark?.dailyWage ?? worker.dailyWage;
  const statuses: { id: AttendanceStatus; label: string }[] = [
    { id: 'present', label: lb.statusPresent[lang] },
    { id: 'half', label: lb.statusHalf[lang] },
    { id: 'absent', label: lb.statusAbsent[lang] },
  ];

  return (
    <article class={page.worker} data-worker-row={worker.id}>
      <div>
        <strong>{worker.name}</strong>
        {phone ? ` · ${phone}` : ''}{' '}
        {!worker.active && <span class={css.stageFloorPill}>{lb.inactiveTag[lang]}</span>}
        <small>
          {worker.trade} · {formatInr(shownWage)}/{lang === 'hi' ? 'दिन' : 'day'}
          {mark?.overtimeHours && mark.status !== 'absent' ? ` · OT ${mark.overtimeHours}h` : ''}
          {' · '}
          <button
            type="button"
            class={page.link}
            aria-label={`${lb.overtimeToggleLink[lang]}: ${worker.name}`}
            aria-expanded={otOpen}
            onClick={() => setOtOpen((prev) => !prev)}
          >
            {lb.overtimeToggleLink[lang]}
          </button>
        </small>
      </div>
      <fieldset class={page.mark}>
        <legend class="visually-hidden">{worker.name}</legend>
        {statuses.map((st) => (
          <button
            key={st.id}
            type="button"
            aria-pressed={mark?.status === st.id}
            disabled={busy}
            onClick={() => onSelectStatus(st.id)}
          >
            {st.label}
          </button>
        ))}
      </fieldset>
      {otOpen && (
        <div class={page.wide}>
          <OvertimeInlineEditor
            worker={worker}
            mark={mark}
            lang={lang}
            busy={busy}
            onSaveOvertime={(hrs, r) => {
              onSaveOvertime(hrs, r);
              setOtOpen(false);
            }}
          />
        </div>
      )}
    </article>
  );
}

function AttendanceDateBar({
  selectedDate,
  todayIso,
  lang,
  onChangeDate,
}: {
  selectedDate: string;
  todayIso: string;
  lang: SiteLanguage;
  onChangeDate: (next: string) => void;
}) {
  return (
    <section class={page.dateBar} aria-label={lb.attendanceDateLabel[lang]}>
      <Button
        size="sm"
        icon="chevron-left"
        aria-label={lb.prevDayBtn[lang]}
        onClick={() => onChangeDate(addCalendarDays(selectedDate, -1))}
      />
      <input
        aria-label={lb.attendanceDateLabel[lang]}
        type="date"
        max={todayIso}
        value={selectedDate}
        onInput={(e) => {
          const next = e.currentTarget.value;
          if (next) onChangeDate(next > todayIso ? todayIso : next);
        }}
      />
      <Button
        size="sm"
        icon="chevron-right"
        aria-label={lb.nextDayBtn[lang]}
        disabled={selectedDate >= todayIso}
        onClick={() => onChangeDate(addCalendarDays(selectedDate, 1))}
      />
      {selectedDate !== todayIso && (
        <Button size="sm" variant="ghost" onClick={() => onChangeDate(todayIso)}>
          {lb.todayJumpBtn[lang]}
        </Button>
      )}
      <strong class={page.push}>{formatSiteDate(selectedDate, lang)}</strong>
    </section>
  );
}

export function SiteAttendancePanel({
  site,
  selectedDate,
  unpricedOvertime,
  lang,
  busy,
  onChangeDate,
  onUpdateSite,
  onOpenAddWorker,
}: {
  site: SiteManagement;
  selectedDate: string;
  unpricedOvertime: SiteLedgerUnpricedOvertime[];
  lang: SiteLanguage;
  busy: boolean;
  onChangeDate: (next: string) => void;
  onUpdateSite: (updater: (prev: SiteManagement) => SiteManagement) => Promise<void>;
  onOpenAddWorker: () => void;
}) {
  const dayBook = site.attendance[selectedDate] ?? {};
  const workers = workersVisibleOnDate(site.workers, dayBook);
  const todayIso = localTodayIso();
  const say = useSay();

  return (
    <div class={page.stack}>
      <AttendanceDateBar
        selectedDate={selectedDate}
        todayIso={todayIso}
        lang={lang}
        onChangeDate={onChangeDate}
      />
      {unpricedOvertime.length > 0 && (
        <InlineAlert tone="warning" role="note">
          <p>
            {lb.overtimeNoRateWarning[lang]} (
            {unpricedOvertime.map((u) => `${u.name} · ${formatSiteDate(u.date, lang)}`).join(', ')})
          </p>
        </InlineAlert>
      )}
      {workers.length === 0 ? (
        <section class={page.card}>
          <p class={css.leadText}>{lb.noWorkersEmpty[lang]}</p>
          <div>
            <Button variant="primary" icon="plus" onClick={onOpenAddWorker}>
              {lb.addWorkerBtn[lang]}
            </Button>
          </div>
        </section>
      ) : (
        <div class={page.card}>
          <div class={page.actions}>
            <Button
              variant="primary"
              icon="check"
              disabled={busy}
              onClick={() => void onUpdateSite((p) => markAllUnmarkedPresent(p, selectedDate))}
            >
              {lb.markAllPresentBtn[lang]}
            </Button>
            <Button icon="plus" disabled={busy} onClick={onOpenAddWorker}>
              {lb.addWorkerBtn[lang]}
            </Button>
          </div>
          <p class={page.muted}>{lb.tapToClear[lang]}</p>
          <div>
            {workers.map((w) => (
              <WorkerAttendanceRow
                key={`${w.id}-${selectedDate}`}
                worker={w}
                phone={sameName(site.workers, w.name, w.id) ? w.phone : undefined}
                mark={dayBook[w.id]}
                lang={lang}
                busy={busy}
                onSelectStatus={(st) => {
                  const mark = dayBook[w.id];
                  const clears = mark?.status === st;
                  if (clears && mark?.overtimeHours && !window.confirm(lb.clearWithOvertime[lang]))
                    return;
                  const ended = !clears && st === 'absent' && Boolean(mark?.overtimeHours);
                  void onUpdateSite((p) =>
                    clears
                      ? clearWorkerMark(p, selectedDate, w.id)
                      : setWorkerAttendanceStatus(p, selectedDate, w, st),
                  ).then(() => {
                    // A plain mark shows on its own button; only a removed overtime needs words.
                    if (ended) say(`${w.name}: ${mt.otEnded[lang]}`);
                  });
                }}
                onSaveOvertime={(hrs, r) =>
                  void onUpdateSite((p) => updateWorkerOvertime(p, selectedDate, w, hrs, r)).then(
                    () => say(savedLine(lang, `${w.name}, ${lb.overtimeHoursLabel[lang]}`)),
                  )
                }
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
