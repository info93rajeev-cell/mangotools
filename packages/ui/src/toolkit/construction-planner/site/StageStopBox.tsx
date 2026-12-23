import type { SiteStage } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, TextInput } from '../../../primitives/inputs.tsx';
import { isValidQuantity } from './labourActions.ts';
import { plainNumber } from './moneyInput.ts';
import page from './ownerPage.module.css';
import { CUBE_STAGES, isPour } from './pourChecks.ts';
import type { DetailCtrl } from './SiteStageActions.tsx';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { MIN_PROP_CUBE } from './stageStop.ts';

/** The stop itself. An engineer can answer for it in writing; a slab younger than 7 days has no way past. */
export function StageStopBox({
  c,
  busy,
  lang,
}: {
  c: DetailCtrl;
  busy: boolean;
  lang: SiteLanguage;
}) {
  const [by, setBy] = useState('');
  const [reason, setReason] = useState('');
  const [cube, setCube] = useState('');
  const [error, setError] = useState('');
  const { stop } = c;
  if (!stop) return null;
  const save = () => {
    if (by.trim().length < 3 || reason.trim().length < 5) return setError(st.overrideMissing[lang]);
    if (stop.needsCube && !isValidQuantity(cube)) return setError(st.overrideCubeMissing[lang]);
    if (stop.needsCube && Number(plainNumber(cube)) < MIN_PROP_CUBE)
      return setError(st.overrideCubeLow[lang]);
    c.commitOverride(
      {
        date: localTodayIso(),
        by: by.trim(),
        reason: reason.trim(),
        skipped: stop.skipped,
        ...(stop.needsCube ? { cubeStrength: plainNumber(cube) } : {}),
      },
      stop.then,
    );
  };
  return (
    <InlineAlert tone="danger" role="alert">
      <div class={page.stack} data-stage-stop="">
        <strong>{stop.text}</strong>
        {stop.names.length > 0 && <p>{stop.names.join(', ')}</p>}
        {stop.skipped.length > 0 && (
          <details>
            <summary>{st.overrideBtn[lang]}</summary>
            <div class={page.moreBody}>
              <p>{st.overrideHint[lang]}</p>
              <Field id="cp-stop-by" label={st.engineerNameLabel[lang]}>
                <TextInput id="cp-stop-by" value={by} maxLength={160} onValue={setBy} />
              </Field>
              <Field id="cp-stop-reason" label={st.overrideReason[lang]}>
                <TextInput id="cp-stop-reason" value={reason} maxLength={400} onValue={setReason} />
              </Field>
              {stop.needsCube && (
                <Field id="cp-stop-cube" label={st.overrideCube[lang]}>
                  <NumberField id="cp-stop-cube" value={cube} onValue={setCube} />
                </Field>
              )}
              {error && <p role="alert">{error}</p>}
              <div>
                <Button size="sm" disabled={busy} onClick={save}>
                  {st.overrideBtn[lang]}
                </Button>
              </div>
            </div>
          </details>
        )}
        <div>
          <Button size="sm" variant="ghost" onClick={() => c.setStop(null)}>
            {s.cancelWizardBtn[lang]}
          </Button>
        </div>
      </div>
    </InlineAlert>
  );
}

/** Every time this work went ahead with a check open, for good. */
export function StageOverrideNotes({ stage, lang }: { stage: SiteStage; lang: SiteLanguage }) {
  if (!stage.overrides?.length) return null;
  return (
    <InlineAlert tone="warning" role="note">
      {stage.overrides.map((item, i) => (
        <p key={i}>
          <strong>{st.overrideShown[lang]}</strong> · {formatSiteDate(item.date, lang)} · {item.by}:{' '}
          {item.reason}
          {item.cubeStrength ? ` · ${st.overrideCube[lang]}: ${item.cubeStrength}` : ''}
        </p>
      ))}
    </InlineAlert>
  );
}

/** 7 and 28 day strengths, asked for once the pour is finished. */
function CubeResultFields({
  stage,
  lang,
  onPatchStage,
}: {
  stage: SiteStage;
  lang: SiteLanguage;
  onPatchStage: (updater: (prev: SiteStage) => SiteStage) => void;
}) {
  if (stage.status !== 'done' || !CUBE_STAGES.includes(stage.templateId)) return null;
  const field = (key: 'day7' | 'day28', label: string) => (
    <Field id={`cube-${key}-${stage.id}`} label={label}>
      <NumberField
        id={`cube-${key}-${stage.id}`}
        value={stage.cubeResults?.[key] ?? ''}
        onValue={(typed) =>
          onPatchStage((prev) => {
            const { [key]: _, ...rest } = prev.cubeResults ?? {};
            const value = isValidQuantity(typed) ? { [key]: plainNumber(typed) } : {};
            return { ...prev, cubeResults: { ...rest, ...value } };
          })
        }
      />
    </Field>
  );
  return (
    <section class={page.stack} data-cube-results="">
      <strong>{st.cubeHeading[lang]}</strong>
      <div class={page.form}>
        {field('day7', st.cubeDay7[lang])}
        {field('day28', st.cubeDay28[lang])}
      </div>
      <p class={page.muted}>{st.cubeHelp[lang]}</p>
    </section>
  );
}

/** The pour date decides when props come out, so it changes only with a name and a reason. */
function PourDateFix({
  stage,
  lang,
  onPatchStage,
}: {
  stage: SiteStage;
  lang: SiteLanguage;
  onPatchStage: (updater: (prev: SiteStage) => SiteStage) => void;
}) {
  const [date, setDate] = useState(stage.actualFinish ?? '');
  const [by, setBy] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  if (stage.status !== 'done' || !isPour(stage) || !stage.actualFinish) return null;
  const old = stage.actualFinish;
  const save = () => {
    if (date > localTodayIso()) return setError(ms.futureDateError[lang]);
    if (by.trim().length < 3 || reason.trim().length < 5) return setError(st.overrideMissing[lang]);
    setError('');
    const change = `${st.dateChanged[lang]}: ${formatSiteDate(old, lang)} → ${formatSiteDate(date, lang)}. ${reason.trim()}`;
    onPatchStage((prev) => ({
      ...prev,
      actualFinish: date,
      ...(prev.actualStart && prev.actualStart > date ? { actualStart: date } : {}),
      overrides: [
        ...(prev.overrides ?? []),
        { date: localTodayIso(), by: by.trim(), reason: change.slice(0, 500), skipped: [] },
      ],
    }));
    setBy('');
    setReason('');
  };
  return (
    <details class={page.more} data-pour-date="">
      <summary>
        {st.fixDate[lang]}: {formatSiteDate(old, lang)}
      </summary>
      <div class={page.moreBody}>
        <p class={page.muted}>{st.fixDateHint[lang]}</p>
        <Field id={`pour-date-${stage.id}`} label={st.actualFinishLabel[lang]}>
          <input
            id={`pour-date-${stage.id}`}
            type="date"
            class={css.dateInput}
            max={localTodayIso()}
            value={date}
            onInput={(e) => e.currentTarget.value && setDate(e.currentTarget.value)}
          />
        </Field>
        <Field id={`pour-by-${stage.id}`} label={st.engineerNameLabel[lang]}>
          <TextInput id={`pour-by-${stage.id}`} value={by} maxLength={160} onValue={setBy} />
        </Field>
        <Field id={`pour-why-${stage.id}`} label={ms.reasonLabel[lang]}>
          <TextInput
            id={`pour-why-${stage.id}`}
            value={reason}
            maxLength={300}
            onValue={setReason}
          />
        </Field>
        {error && <p role="alert">{error}</p>}
        <div>
          <Button size="sm" disabled={date === old} onClick={save}>
            {st.fixDate[lang]}
          </Button>
        </div>
      </div>
    </details>
  );
}

/** What belongs to a finished pour: its date and its cube results. */
export function PourRecords(props: Parameters<typeof CubeResultFields>[0]) {
  return (
    <>
      <PourDateFix key={props.stage.actualFinish} {...props} />
      <CubeResultFields {...props} />
    </>
  );
}
