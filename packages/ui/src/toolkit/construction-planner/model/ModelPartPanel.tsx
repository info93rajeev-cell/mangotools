import {
  BUILD_PART_STEPS,
  type BuildPart,
  type BuildRoom,
  type SiteRole,
} from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { formatIsoDate, getPartDisplayName, todayIsoDate } from './modelActions.ts';
import { evaluatePartGuard } from './modelGuards.ts';
import css from './modelProgress.module.css';
import {
  MODEL_ZONE_LABELS,
  type ModelZone,
  modelStepLabel,
  modelText,
  modelStrings as ms,
} from './modelStrings.ts';

interface ModelPartPanelProps {
  part: BuildPart | null;
  allParts: BuildPart[];
  rooms: BuildRoom[];
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  onRecordStep: (payload: {
    partId: string;
    date: string;
    by: string;
    note: string;
    allowedBy?: { name: string; reason: string };
  }) => Promise<void>;
  onUndo: (partId: string) => Promise<void>;
  onToggleTomorrow: (partId: string) => Promise<void>;
}

function PartFacts({ part, lang }: { part: BuildPart; lang: SiteLanguage }) {
  const facts = part.facts;
  if (!facts) return null;
  const rows: [string, string | undefined][] = [
    [modelText(ms.factSize, lang), facts.size],
    [modelText(ms.factBars, lang), facts.bars],
    [modelText(ms.factMaterial, lang), facts.material],
    [modelText(ms.factCircuit, lang), facts.circuit],
    [modelText(ms.factPipe, lang), facts.pipe],
  ];
  const visible = rows.filter(([, val]) => Boolean(val));
  if (!visible.length) return null;
  return (
    <div class={css.specBox}>
      <strong>{modelText(ms.specHeading, lang)}</strong>
      {visible.map(([label, val]) => (
        <span key={label}>
          <b>{label}:</b> {val}
        </span>
      ))}
    </div>
  );
}

function PartHistoryList({
  part,
  role,
  lang,
}: {
  part: BuildPart;
  role: SiteRole;
  lang: SiteLanguage;
}) {
  const steps = BUILD_PART_STEPS[part.kind];
  return (
    <ul class={css.historyList}>
      {part.log.length === 0 ? (
        <li class={css.soft}>{modelText(ms.emptyHistory, lang)}</li>
      ) : (
        [...part.log].reverse().map((entry) => (
          <li key={entry.id}>
            <b>{formatIsoDate(entry.date)}</b> {modelStepLabel(steps[entry.step] ?? '', role, lang)}
            {entry.by ? ` · ${entry.by}` : ''}
            {entry.note ? <div class={css.soft}>{entry.note}</div> : null}
            {entry.allowedBy ? (
              <div class={css.soft}>
                {modelText(ms.allowedByPrefix, lang)}
                {entry.allowedBy.name} — {entry.allowedBy.reason}
              </div>
            ) : null}
          </li>
        ))
      )}
    </ul>
  );
}

function PartStepsList({
  part,
  role,
  lang,
}: {
  part: BuildPart;
  role: SiteRole;
  lang: SiteLanguage;
}) {
  const steps = BUILD_PART_STEPS[part.kind];
  const doneCount = part.log.length;
  return (
    <ol class={css.stepList}>
      {steps.map((stepKey, idx) => {
        const hist = part.log[idx];
        const cls = idx < doneCount ? css.stepDone : idx === doneCount ? css.stepNext : '';
        return (
          <li key={stepKey} class={`${css.stepItem} ${cls}`}>
            <span>{idx < doneCount ? '✓' : idx === doneCount ? '●' : '○'}</span>
            <span>{modelStepLabel(stepKey, role, lang)}</span>
            <span class={css.soft}>{hist ? formatIsoDate(hist.date) : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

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
        class={css.pillBtn}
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

function PartActionForm(props: {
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
}) {
  const { part, lang, role, busy, guardBlocked, hardLock, onWarn, guardMessage } = props;
  const [date, setDate] = useState(() => todayIsoDate());
  const [by, setBy] = useState('');
  const [note, setNote] = useState('');
  const [overrideOn, setOverrideOn] = useState(false);
  const [overrideName, setOverrideName] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  useEffect(() => {
    setOverrideOn(false);
    setOverrideReason('');
  }, [part.id, part.log.length]);
  const canOverride = guardBlocked && !hardLock && role === 'engineer' && part.confirmed;
  const submit = async (e: Event) => {
    e.preventDefault();
    if (!part.confirmed || part.log.length >= BUILD_PART_STEPS[part.kind].length) return;
    if (guardBlocked && !(canOverride && overrideOn))
      return onWarn(`${modelText(ms.guardBlockedPrefix, lang)}${guardMessage}`);
    if (guardBlocked && (!overrideName.trim() || !overrideReason.trim()))
      return onWarn(modelText(ms.overrideMissingFields, lang));
    const allowedBy = guardBlocked
      ? { name: overrideName.trim(), reason: overrideReason.trim() }
      : undefined;
    await props.onRecord({ partId: part.id, date: date || todayIsoDate(), by, note, allowedBy });
    setNote('');
  };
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
        busy={busy}
        onUndo={props.onUndo}
        onToggleTomorrow={props.onToggleTomorrow}
      />
    </form>
  );
}

export function ModelPartPanel(props: ModelPartPanelProps) {
  const { part, allParts, rooms, lang, role, busy, onRecordStep, onUndo, onToggleTomorrow } = props;
  const [warnText, setWarnText] = useState('');

  useEffect(() => {
    setWarnText('');
  }, [part?.id, part?.log.length]);

  if (!part) {
    return (
      <aside class={css.panel}>
        <h2 class={css.panelTitle}>{modelText(ms.selectPartPrompt, lang)}</h2>
      </aside>
    );
  }

  const steps = BUILD_PART_STEPS[part.kind];
  const doneCount = part.log.length;
  const guard =
    doneCount < steps.length
      ? evaluatePartGuard(part, allParts, lang)
      : { blocked: false, message: '', hardLock: false };
  const zoneKey = String(part.level) as ModelZone;
  const zoneText = modelText(MODEL_ZONE_LABELS[zoneKey] ?? MODEL_ZONE_LABELS['0'], lang);

  return (
    <aside class={css.panel}>
      <div>
        <h2 class={css.panelTitle}>{getPartDisplayName(part, rooms, lang)}</h2>
        <p class={css.soft}>
          {zoneText} · {part.mark}
        </p>
        {!part.confirmed && (
          <p style={{ margin: '6px 0 0' }}>
            <span class={css.badgeWarn}>{modelText(ms.unconfirmedBadge, lang)}</span>
          </p>
        )}
      </div>
      {role === 'engineer' && <PartFacts part={part} lang={lang} />}
      <PartStepsList part={part} role={role} lang={lang} />
      {!part.confirmed && <p class={css.guardAlert}>{modelText(ms.unconfirmedHint, lang)}</p>}
      {(warnText || guard.message) && (
        <p class={css.guardAlert} role="alert">
          {warnText || guard.message}
        </p>
      )}
      {guard.hardLock && doneCount < steps.length && (
        <p class={css.soft}>{modelText(ms.propRemovalLocked, lang)}</p>
      )}
      <PartActionForm
        part={part}
        lang={lang}
        role={role}
        busy={busy}
        guardBlocked={guard.blocked}
        hardLock={guard.hardLock}
        guardMessage={guard.message}
        onRecord={onRecordStep}
        onUndo={onUndo}
        onToggleTomorrow={onToggleTomorrow}
        onWarn={setWarnText}
      />
      <PartHistoryList part={part} role={role} lang={lang} />
    </aside>
  );
}
