import {
  BUILD_PART_STEPS,
  type BuildModel,
  type BuildPart,
  type BuildRoom,
  type PartFault,
  type PartTestResult,
  type SiteRole,
} from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { formatIsoDate, getPartDisplayName } from './modelActions.ts';
import { modelGuardStrings as gs } from './modelGuardStrings.ts';
import { describePartGuard, type PartGuards } from './modelGuards.ts';
import css from './modelProgress.module.css';
import { modelStepLabel, modelText, modelStrings as ms, zoneLabel } from './modelStrings.ts';
import { PartActionForm } from './PartActionForm.tsx';
import { PartFaultsPanel } from './PartFaultsPanel.tsx';
import { openFaultGuardWarning } from './partFaults.ts';
import { partFacts, partMark } from './partLabels.ts';
import { saveFailedTest, testText } from './partTests.ts';
import { partWarnings } from './roomWorkRules.ts';
import { workText } from './roomWorkStrings.ts';
import { PhotoList } from './StepPhotos.tsx';
export interface ModelPartPanelProps {
  wallsCarrySlab?: boolean;
  part: BuildPart | null;
  allParts: BuildPart[];
  rooms: BuildRoom[];
  faults?: readonly PartFault[];
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  guards: PartGuards;
  onRecordStep: (payload: {
    test?: PartTestResult;
    photos?: string[];
    partId: string;
    date: string;
    by: string;
    note: string;
    allowedBy?: { name: string; reason: string };
  }) => Promise<void>;
  onUndo: (partId: string, photoStepId?: string) => Promise<void>;
  onToggleTomorrow: (partId: string) => Promise<void>;
  onUpdateModel?: (fn: (m: BuildModel) => BuildModel) => Promise<void>;
}

function PartFacts(props: { part: BuildPart; rooms: BuildRoom[]; lang: SiteLanguage }) {
  const { part, rooms, lang } = props;
  const visible = partFacts(part, lang);
  if (!visible.length) return null;
  return (
    <div class={css.specBox}>
      <strong>{modelText(ms.specHeading, lang)}</strong>
      {visible.map(([label, val]) => (
        <span key={label}>
          <b>{label}:</b> {val}
        </span>
      ))}
      {partWarnings(part, rooms).map((code) => (
        <span key={code} data-part-warning={code}>
          ⚠ {workText(code, lang)}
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
            <b>{formatIsoDate(entry.date, lang)}</b>{' '}
            {modelStepLabel(steps[entry.step] ?? '', role, lang, part.kind)}
            {entry.by && ` · ${entry.by}`}
            {entry.test && <div>{testText(entry.test, lang)}</div>}
            {entry.note ? <div class={css.soft}>{entry.note}</div> : null}
            {entry.photos?.length ? <PhotoList photos={entry.photos} lang={lang} /> : null}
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

/** Asked only where it matters: a wall or slab in a drawing without a single column. */
function NoColumnsChoice({
  part,
  allParts,
  wallsCarrySlab,
  lang,
  busy,
  onUpdateModel,
}: Omit<ModelPartPanelProps, 'part'> & { part: BuildPart }) {
  const asks = part.kind === 'wall' || part.kind === 'slab';
  if (!asks || !onUpdateModel || allParts.some((p) => p.kind === 'column')) return null;
  return (
    <label class={css.checkboxRow}>
      <input
        type="checkbox"
        checked={wallsCarrySlab ?? false}
        disabled={busy}
        onChange={(e) => {
          const on = e.currentTarget.checked;
          void onUpdateModel((m) => ({ ...m, wallsCarrySlab: on }));
        }}
      />
      <span>
        {modelText(gs.noColumnsHouse, lang)}
        <small class={css.soft}> {modelText(gs.noColumnsHint, lang)}</small>
      </span>
    </label>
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
            <span>{modelStepLabel(stepKey, role, lang, part.kind)}</span>
            <span class={css.soft}>{hist ? formatIsoDate(hist.date, lang) : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function ModelPartPanel(props: ModelPartPanelProps) {
  const { part, allParts, rooms, lang, role, busy, onRecordStep, onUndo, onToggleTomorrow } = props;
  const [warnText, setWarnText] = useState('');

  useEffect(() => {
    setWarnText('');
    // A rejected save also changes log length on rollback. Keep its warning visible.
  }, [part?.id]);

  if (!part) {
    return (
      <aside class={css.panel}>
        <h2 class={css.panelTitle}>{modelText(ms.selectPartPrompt, lang)}</h2>
      </aside>
    );
  }

  const steps = BUILD_PART_STEPS[part.kind];
  const doneCount = part.log.length;
  const baseGuard =
    doneCount < steps.length
      ? describePartGuard(part, allParts, rooms, props.guards, lang)
      : { blocked: false, message: '', note: '', hardLock: false };
  const faultGuard = openFaultGuardWarning(part, allParts, props.faults, lang);
  const guard = {
    ...baseGuard,
    blocked: baseGuard.blocked || faultGuard.blocked,
    message: [baseGuard.message, faultGuard.message].filter(Boolean).join(' · '),
  };
  const zoneText = zoneLabel(String(part.level), allParts, lang);

  return (
    <aside class={css.panel}>
      <div>
        <h2 class={css.panelTitle}>{getPartDisplayName(part, rooms, lang)}</h2>
        <p class={css.soft}>
          {zoneText}
          {partMark(part) && ` · ${partMark(part)}`}
        </p>
        {!part.confirmed && (
          <p style={{ margin: '6px 0 0' }}>
            <span class={css.badgeWarn}>{modelText(ms.unconfirmedBadge, lang)}</span>
          </p>
        )}
      </div>
      {part.schematic && (
        <p class={css.soft}>{workText(part.boxes.length ? 'hint' : 'listOnly', lang)}</p>
      )}
      <PartFacts part={part} rooms={rooms} lang={lang} />
      <PartStepsList part={part} role={role} lang={lang} />
      {!part.confirmed && <p class={css.guardAlert}>{modelText(ms.unconfirmedHint, lang)}</p>}
      {(warnText || guard.message) && (
        <p class={css.guardAlert} role="alert">
          {warnText || guard.message}
        </p>
      )}
      <NoColumnsChoice {...props} part={part} />
      {guard.note && <p class={css.soft}>{guard.note}</p>}
      <PartActionForm
        key={part.id}
        part={part}
        lang={lang}
        role={role}
        busy={busy || props.guards.status === 'loading'}
        guardBlocked={guard.blocked}
        hardLock={guard.hardLock}
        guardMessage={guard.message}
        onRecord={onRecordStep}
        onFailedTest={async (entry) =>
          props.onUpdateModel?.((m) => saveFailedTest(m, { ...entry, partId: part.id }))
        }
        onUndo={onUndo}
        onToggleTomorrow={onToggleTomorrow}
        onWarn={setWarnText}
      />
      <PartHistoryList part={part} role={role} lang={lang} />
      {props.onUpdateModel && (
        <PartFaultsPanel
          part={part}
          faults={props.faults}
          lang={lang}
          busy={busy}
          onUpdateModel={props.onUpdateModel}
        />
      )}
    </aside>
  );
}
