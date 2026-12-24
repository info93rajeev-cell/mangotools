import { BUILD_PART_STEPS, type BuildPart, type SiteRole } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { calendarDaysBetween } from '../site/siteFormat.ts';
import type { SiteLanguage } from '../site/siteStrings.ts';
import type { ModelPartPanelProps } from './ModelPartPanel.tsx';
import { todayIsoDate } from './modelActions.ts';
import { GUARD_TEXTS } from './modelGuardStrings.ts';
import css from './modelProgress.module.css';
import { modelStepLabel, modelText, modelStrings as ms } from './modelStrings.ts';
import { PartOverrideFields } from './PartOverrideFields.tsx';
import { PartTestFields } from './PartTestFields.tsx';
import { partTestStrings as ts } from './partTestStrings.ts';
import { EMPTY_TEST, isStepDateWrong, nextTest, readTest } from './partTests.ts';
import { photoError, photoText } from './photoStrings.ts';
import { PhotoPicker, usePhotoDraft } from './StepPhotos.tsx';

function PartFormButtons(props: {
  part: BuildPart;
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  onUndo: ModelPartPanelProps['onUndo'];
  onToggleTomorrow: ModelPartPanelProps['onToggleTomorrow'];
}) {
  const { part, lang, role, busy, onUndo, onToggleTomorrow } = props;
  const steps = BUILD_PART_STEPS[part.kind];
  const doneCount = part.log.length;
  const nextStepKey = steps[doneCount];
  return (
    <div class={css.row}>
      <button
        type="submit"
        class={`${css.pillBtn} ${css.goBtn}`}
        disabled={busy || !part.confirmed || doneCount >= steps.length}
      >
        {nextStepKey
          ? `${modelText(ms.recordPrefix, lang)}${modelStepLabel(nextStepKey, role, lang, part.kind)}`
          : modelText(ms.allDone, lang)}
      </button>
      <button
        type="button"
        class={`${css.pillBtn} ${css.toggleBtn}`}
        aria-pressed={Boolean(part.plannedFor)}
        disabled={busy || !part.confirmed || doneCount >= steps.length}
        onClick={() => void onToggleTomorrow(part.id)}
      >
        {modelText(ms.doTomorrow, lang)}
      </button>
      <button
        type="button"
        class={css.pillBtn}
        disabled={busy || doneCount === 0}
        onClick={() => void onUndo(part.id)}
      >
        {modelText(ms.undoLast, lang)}
      </button>
    </div>
  );
}

function PartMetaInputs(props: {
  lang: SiteLanguage;
  date: string;
  by: string;
  note: string;
  /** The day of the step before, which this one cannot come before. */
  minDate: string | undefined;
  isTest: boolean;
  onDate: (v: string) => void;
  onBy: (v: string) => void;
  onNote: (v: string) => void;
}) {
  const { lang, date, by, note, onDate, onBy, onNote } = props;
  return (
    <>
      <div class={css.twoCols}>
        <label class={css.fieldLabel}>
          {modelText(ms.dateLabel, lang)}
          <input
            class={css.input}
            type="date"
            value={date}
            min={props.minDate}
            max={todayIsoDate()}
            onInput={(e) => onDate(e.currentTarget.value)}
          />
        </label>
        <label class={css.fieldLabel}>
          {modelText(props.isTest ? ts.whoTested : ms.whoLabel, lang)}
          <input
            class={css.input}
            type="text"
            placeholder={modelText(ms.whoPlaceholder, lang)}
            value={by}
            onInput={(e) => onBy(e.currentTarget.value)}
          />
        </label>
      </div>
      <label class={css.fieldLabel}>
        {modelText(ms.noteLabel, lang)}
        <input
          class={css.input}
          type="text"
          placeholder={modelText(ms.notePlaceholder, lang)}
          value={note}
          onInput={(e) => onNote(e.currentTarget.value)}
        />
      </label>
    </>
  );
}

interface StepProps {
  part: BuildPart;
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  guardBlocked: boolean;
  hardLock: boolean;
  onRecord: ModelPartPanelProps['onRecordStep'];
  onFailedTest: (entry: {
    reason: string;
    date: string;
    by: string;
    photos?: string[];
  }) => Promise<void>;
  onUndo: ModelPartPanelProps['onUndo'];
  onToggleTomorrow: ModelPartPanelProps['onToggleTomorrow'];
  onWarn: (msg: string) => void;
  guardMessage: string;
}
function unavailable(part: BuildPart) {
  return !part.confirmed || part.log.length >= BUILD_PART_STEPS[part.kind].length;
}
/** The day typed here counts, not only today: seven full days after the pour. */
function curedTooSoon(part: BuildPart, date: string): boolean {
  const steps: readonly string[] = BUILD_PART_STEPS[part.kind];
  const pour = part.log.at(-1)?.date;
  return steps[part.log.length] === 'cured' && !!pour && calendarDaysBetween(pour, date) < 7;
}

interface Override {
  on: boolean;
  name: string;
  reason: string;
}

/** The first thing that keeps this step from being saved, in plain words. */
function stepProblem(props: StepProps, date: string, override: Override) {
  const { part, lang, role, guardBlocked, hardLock } = props;
  const mayOverride = guardBlocked && !hardLock && role === 'engineer';
  if (guardBlocked && !(mayOverride && override.on))
    return `${modelText(ms.guardBlockedPrefix, lang)}${props.guardMessage}`;
  if (guardBlocked && (!override.name.trim() || !override.reason.trim()))
    return modelText(ms.overrideMissingFields, lang);
  if (isStepDateWrong(part, date, todayIsoDate())) return modelText(ms.dateWrong, lang);
  if (curedTooSoon(part, date)) return modelText(GUARD_TEXTS['curing-days'], lang);
  return '';
}

/** The test answers of this step. A failed test is saved as a fault and never as a step. */
function useStepTest({ part, lang, role }: StepProps) {
  const [draft, setDraft] = useState(EMPTY_TEST);
  const kind = unavailable(part) ? null : nextTest(part);
  const reading = kind ? readTest(kind, draft, lang, role) : null;
  const problem =
    reading?.state === 'missing'
      ? ts.askResult[lang]
      : reading?.state === 'badNumber'
        ? ts.badNumber[lang]
        : '';
  return { draft, setDraft, clear: () => setDraft(EMPTY_TEST), kind, reading, problem };
}

const NO_OVERRIDE: Override = { on: false, name: '', reason: '' };

function useStepForm(props: StepProps) {
  const { part, lang, role, busy, guardBlocked, hardLock, onWarn } = props;
  const draft = usePhotoDraft();
  const test = useStepTest(props);
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState(() => todayIsoDate());
  const [by, setBy] = useState('');
  const [note, setNote] = useState('');
  const [override, setOverride] = useState(NO_OVERRIDE);
  // The form is keyed by part. Clear override inputs only after the write succeeds.
  const resetOverride = () => setOverride((o) => ({ ...o, on: false, reason: '' }));

  const save = async () => {
    const day = date || todayIsoDate();
    const photos = draft.photos.length ? { photos: draft.photos } : {};
    const { reading } = test;
    if (reading?.state === 'failed') {
      await props.onFailedTest({ reason: reading.reason, date: day, by, ...photos });
      onWarn(ts.savedFault[lang]);
    } else {
      const allowedBy = { name: override.name.trim(), reason: override.reason.trim() };
      await props.onRecord({
        partId: part.id,
        date: day,
        by,
        note,
        allowedBy: guardBlocked ? allowedBy : undefined,
        ...(reading?.state === 'passed' ? { test: reading.result } : {}),
        ...photos,
      });
      setNote('');
    }
    test.clear();
    draft.clear();
    resetOverride();
  };
  const submit = async (e: Event) => {
    e.preventDefault();
    if (busy || saving || draft.reading || unavailable(part)) return;
    const nameless = test.kind && !by.trim() ? ts.askTester[lang] : '';
    const problem = stepProblem(props, date, override) || test.problem || nameless;
    if (problem) return onWarn(problem);
    setSaving(true);
    onWarn('');
    try {
      await save();
    } catch (error) {
      onWarn(photoError(error, lang));
    } finally {
      setSaving(false);
    }
  };
  const canOverride = guardBlocked && !hardLock && role === 'engineer' && part.confirmed;
  return {
    ...{ submit, resetOverride, date, by, note, setDate, setBy, setNote, saving },
    ...{ override, setOverride, canOverride, draft, test },
  };
}

export function PartActionForm(props: StepProps) {
  const { part, lang, role, busy, onWarn } = props;
  const f = useStepForm(props);
  const undo = async (id: string) => {
    const last = part.log.at(-1);
    if (last?.photos?.length && !window.confirm(photoText('undo', lang))) return;
    try {
      await props.onUndo(id, last?.id);
      onWarn('');
      f.resetOverride();
    } catch (error) {
      onWarn(photoError(error, lang));
    }
  };
  return (
    <form class={css.form} onSubmit={(e) => void f.submit(e)}>
      <PartMetaInputs
        lang={lang}
        date={f.date}
        by={f.by}
        note={f.note}
        minDate={part.log.at(-1)?.date}
        isTest={f.test.kind !== null}
        onDate={f.setDate}
        onBy={f.setBy}
        onNote={f.setNote}
      />
      {f.test.kind && (
        <PartTestFields
          kind={f.test.kind}
          draft={f.test.draft}
          lang={lang}
          role={role}
          onChange={f.test.setDraft}
        />
      )}
      {!unavailable(part) && <PhotoPicker lang={lang} draft={f.draft} busy={busy || f.saving} />}
      {f.canOverride && (
        <PartOverrideFields
          lang={lang}
          overrideOn={f.override.on}
          overrideName={f.override.name}
          overrideReason={f.override.reason}
          onToggle={(on) => f.setOverride({ ...f.override, on })}
          onName={(name) => f.setOverride({ ...f.override, name })}
          onReason={(reason) => f.setOverride({ ...f.override, reason })}
        />
      )}
      <PartFormButtons
        part={part}
        lang={lang}
        role={role}
        busy={busy || f.draft.reading || f.saving}
        onUndo={undo}
        onToggleTomorrow={props.onToggleTomorrow}
      />
    </form>
  );
}
