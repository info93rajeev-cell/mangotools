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
import {
  markAllUnmarkedPresent,
  setWorkerAttendanceStatus,
  updateWorkerOvertime,
  workersVisibleOnDate,
} from './labourActions.ts';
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
  const [hours, setHours] = useState(mark?.overtimeHours ?? '');
  const [rate, setRate] = useState(mark?.overtimeRatePerHour ?? '');
  const missingRate = hours.trim() !== '' && Number(hours) > 0 && rate.trim() === '';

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
      {missingRate && (
        <InlineAlert tone="warning" role="note">
          <p>{lb.overtimeNoRateWarning[lang]}</p>
        </InlineAlert>
      )}
      <div>
        <Button variant="secondary" disabled={busy} onClick={() => onSaveOvertime(hours, rate)}>
          {lb.saveOvertimeBtn[lang]}
        </Button>
      </div>
    </div>
  );
}

function WorkerAttendanceRow({
  worker,
  mark,
  lang,
  busy,
  onSelectStatus,
  onSaveOvertime,
}: {
  worker: SiteWorker;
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
    <article class={css.workerRowCard} data-worker-row={worker.id}>
      <div class={css.workerRowTop}>
        <div>
          <span class={css.stageName}>{worker.name}</span>{' '}
          {!worker.active && <span class={css.stageFloorPill}>{lb.inactiveTag[lang]}</span>}
          <p class={css.stageDateLine}>
            {worker.trade} · {formatInr(shownWage)}/{lang === 'hi' ? 'दिन' : 'day'}
            {mark?.overtimeHours ? ` · OT ${mark.overtimeHours}h` : ''}
          </p>
        </div>
        <button
          type="button"
          class={css.smallLinkBtn}
          aria-expanded={otOpen}
          onClick={() => setOtOpen((prev) => !prev)}
        >
          {lb.overtimeToggleLink[lang]}
        </button>
      </div>
      <fieldset class={css.fieldsetReset}>
        <legend class="visually-hidden">{worker.name}</legend>
        <div class={css.statusBtnGroup}>
          {statuses.map((st) => {
            const selected = mark?.status === st.id;
            return (
              <button
                key={st.id}
                type="button"
                class={css.statusChoiceBtn}
                aria-pressed={selected}
                disabled={busy}
                onClick={() => onSelectStatus(st.id)}
              >
                {selected ? `✓ ${st.label}` : st.label}
              </button>
            );
          })}
        </div>
      </fieldset>
      {otOpen && (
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
    <section class={css.datePickerBar} aria-label={lb.attendanceDateLabel[lang]}>
      <div class={css.modeCluster}>
        <Button variant="secondary" onClick={() => onChangeDate(addCalendarDays(selectedDate, -1))}>
          {lb.prevDayBtn[lang]}
        </Button>
        <input
          aria-label={lb.attendanceDateLabel[lang]}
          type="date"
          class={css.dateInputCompact}
          value={selectedDate}
          onInput={(e) => {
            if (e.currentTarget.value) onChangeDate(e.currentTarget.value);
          }}
        />
        <Button variant="secondary" onClick={() => onChangeDate(addCalendarDays(selectedDate, 1))}>
          {lb.nextDayBtn[lang]}
        </Button>
        {selectedDate !== todayIso && (
          <Button variant="ghost" onClick={() => onChangeDate(todayIso)}>
            {lb.todayJumpBtn[lang]}
          </Button>
        )}
      </div>
      <p class={css.dateReadableBadge}>
        <strong>{formatSiteDate(selectedDate, lang)}</strong>
      </p>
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

  return (
    <div class={css.siteShell}>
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
        <section class={css.heroStage}>
          <p class={css.leadText}>{lb.noWorkersEmpty[lang]}</p>
          <Button variant="primary" class={css.primaryCta} onClick={onOpenAddWorker}>
            {lb.addWorkerBtn[lang]}
          </Button>
        </section>
      ) : (
        <>
          <div class={css.attendanceActionRow}>
            <Button
              variant="primary"
              class={css.primaryCta}
              disabled={busy}
              onClick={() => void onUpdateSite((p) => markAllUnmarkedPresent(p, selectedDate))}
            >
              {lb.markAllPresentBtn[lang]}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={onOpenAddWorker}>
              {lb.addWorkerBtn[lang]}
            </Button>
          </div>
          <div class={css.workerList}>
            {workers.map((w) => (
              <WorkerAttendanceRow
                key={`${w.id}-${selectedDate}`}
                worker={w}
                mark={dayBook[w.id]}
                lang={lang}
                busy={busy}
                onSelectStatus={(st) =>
                  void onUpdateSite((p) => setWorkerAttendanceStatus(p, selectedDate, w, st))
                }
                onSaveOvertime={(hrs, r) =>
                  void onUpdateSite((p) => updateWorkerOvertime(p, selectedDate, w, hrs, r))
                }
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
