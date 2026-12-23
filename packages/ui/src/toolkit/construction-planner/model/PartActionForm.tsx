import { BUILD_PART_STEPS, type BuildPart, type SiteRole } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { calendarDaysBetween } from '../site/siteFormat.ts';
import type { SiteLanguage } from '../site/siteStrings.ts';
import type { ModelPartPanelProps } from './ModelPartPanel.tsx';
import { todayIsoDate } from './modelActions.ts';
import { GUARD_TEXTS } from './modelGuardStrings.ts';
import css from './modelProgress.module.css';
import { modelStepLabel, modelText, modelStrings as ms } from './modelStrings.ts';
import { photoError, photoText } from './photoStrings.ts';
import { PhotoPicker, usePhotoDraft } from './StepPhotos.tsx';

function PartOverrideFields(props: {
  lang: SiteLanguage;
  overrideOn: boolean;
  overrideName: string;
  overrideReason: string;
  onToggle: (v: boolean) => void;
  onName: (v: string) => void;
  onReason: (v: string) => void;
}) {
  const { lang, overrideOn, overrideName, overrideReason, onToggle, onName, onReason } = props;
  return (
    <div class={css.overrideBox}>
      <strong>{modelText(ms.overrideTitle, lang)}</strong>
      <label class={css.checkboxRow}>
        <input
          type="checkbox"
          checked={overrideOn}
          onChange={(e) => onToggle(e.currentTarget.checked)}
        />
        <span>{modelText(ms.overrideCheckbox, lang)}</span>
      </label>
      {overrideOn && (
        <>
          <input
            class={css.input}
            type="text"
            placeholder={modelText(ms.overrideNameLabel, lang)}
            value={overrideName}
            onInput={(e) => onName(e.currentTarget.value)}
          />
          <input
            class={css.input}
            type="text"
            placeholder={modelText(ms.overrideReasonLabel, lang)}
            value={overrideReason}
            onInput={(e) => onReason(e.currentTarget.value)}
          />
        </>
      )}
    </div>
  );
}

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
          ? `${modelText(ms.recordPrefix, lang)}${modelStepLabel(nextStepKey, role, lang)}`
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
            onInput={(e) => onDate(e.currentTarget.value)}
          />
        </label>
        <label class={css.fieldLabel}>
          {modelText(ms.whoLabel, lang)}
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
function useStepForm(props: StepProps) {
  const { part, lang, role, busy, guardBlocked, hardLock, onWarn, guardMessage } = props;
  const draft = usePhotoDraft();
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState(() => todayIsoDate());
  const [by, setBy] = useState('');
  const [note, setNote] = useState('');
  const [overrideOn, setOverrideOn] = useState(false);
  const [overrideName, setOverrideName] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  // The form is keyed by part. Clear override inputs only after the write succeeds.
  function resetOverride() {
    setOverrideOn(false);
    setOverrideReason('');
  }
  const canOverride = guardBlocked && !hardLock && role === 'engineer' && part.confirmed;
  const disabled = busy || saving || draft.reading || unavailable(part);
  const blocked = guardBlocked && !(canOverride && overrideOn);
  const missing = guardBlocked && (!overrideName.trim() || !overrideReason.trim());
  const photos = draft.photos.length ? { photos: draft.photos } : {};
  const submit = async (e: Event) => {
    e.preventDefault();
    if (disabled) return;
    if (blocked) return onWarn(`${modelText(ms.guardBlockedPrefix, lang)}${guardMessage}`);
    if (missing) return onWarn(modelText(ms.overrideMissingFields, lang));
    if (curedTooSoon(part, date)) return onWarn(modelText(GUARD_TEXTS['curing-days'], lang));
    const allowedBy = guardBlocked
      ? { name: overrideName.trim(), reason: overrideReason.trim() }
      : undefined;
    setSaving(true);
    onWarn('');
    try {
      await props.onRecord({
        partId: part.id,
        date: date || todayIsoDate(),
        by,
        note,
        allowedBy,
        ...photos,
      });
      setNote('');
      draft.clear();
      resetOverride();
    } catch (error) {
      onWarn(photoError(error, lang));
    } finally {
      setSaving(false);
    }
  };
  return {
    submit,
    resetOverride,
    date,
    by,
    note,
    setDate,
    setBy,
    setNote,
    overrideOn,
    overrideName,
    overrideReason,
    setOverrideOn,
    setOverrideName,
    setOverrideReason,
    canOverride,
    draft,
    saving,
  };
}
export function PartActionForm(props: StepProps) {
  const { part, lang, role, busy, onWarn } = props;
  const {
    submit,
    resetOverride,
    date,
    by,
    note,
    setDate,
    setBy,
    setNote,
    overrideOn,
    overrideName,
    overrideReason,
    setOverrideOn,
    setOverrideName,
    setOverrideReason,
    canOverride,
    draft,
    saving,
  } = useStepForm(props);
  return (
    <form class={css.form} onSubmit={(e) => void submit(e)}>
      <PartMetaInputs
        lang={lang}
        date={date}
        by={by}
        note={note}
        onDate={setDate}
        onBy={setBy}
        onNote={setNote}
      />
      {part.confirmed && part.log.length < BUILD_PART_STEPS[part.kind].length && (
        <PhotoPicker lang={lang} draft={draft} busy={busy || saving} />
      )}
      {canOverride && (
        <PartOverrideFields
          lang={lang}
          overrideOn={overrideOn}
          overrideName={overrideName}
          overrideReason={overrideReason}
          onToggle={setOverrideOn}
          onName={setOverrideName}
          onReason={setOverrideReason}
        />
      )}
      <PartFormButtons
        part={part}
        lang={lang}
        role={role}
        busy={busy || draft.reading || saving}
        onUndo={async (id) => {
          const last = part.log.at(-1);
          if (last?.photos?.length && !window.confirm(photoText('undo', lang))) return;
          try {
            await props.onUndo(id, last?.id);
            onWarn('');
            resetOverride();
          } catch (error) {
            onWarn(photoError(error, lang));
          }
        }}
        onToggleTomorrow={props.onToggleTomorrow}
      />
    </form>
  );
}
