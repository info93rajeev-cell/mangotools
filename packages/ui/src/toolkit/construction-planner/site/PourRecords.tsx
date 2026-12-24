import type { SiteStage } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import {
  CONCRETE_GRADES,
  concreteGrade,
  cubeAnswered,
  lowCube,
  lowCubeText,
} from './cubeResult.ts';
import { DraftNote } from './DraftNote.tsx';
import { isValidQuantity } from './labourActions.ts';
import { plainNumber } from './moneyInput.ts';
import page from './ownerPage.module.css';
import { CUBE_STAGES, isPour } from './pourChecks.ts';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import flowCss from './stageFlow.module.css';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import { useFormDraft } from './useFormDraft.ts';

export interface PourRecordsProps {
  stage: SiteStage;
  lang: SiteLanguage;
  /** Names the project and the stage, for what was typed and not saved yet. */
  draftKey: string;
  onPatchStage: (updater: (prev: SiteStage) => SiteStage) => void;
}

/** The engineer's written answer to a low result. The pour keeps it for good. */
function CubeAnswerForm({ stage, lang, draftKey, onPatchStage }: PourRecordsProps) {
  const draft = useFormDraft(`cube:${draftKey}`, { by: '', reason: '' });
  const { by, reason } = draft.values;
  const [error, setError] = useState('');
  const value = lowCube(stage)?.value;
  const save = () => {
    if (by.trim().length < 3 || reason.trim().length < 5) return setError(st.overrideMissing[lang]);
    const answer = { date: localTodayIso(), by: by.trim(), reason: reason.trim() };
    draft.clear();
    onPatchStage((prev) => ({
      ...prev,
      overrides: [
        ...(prev.overrides ?? []),
        { ...answer, skipped: [prev.id], ...(value ? { cubeStrength: value } : {}) },
      ],
    }));
  };
  return (
    <details open={draft.restored || undefined}>
      <summary>{fl.cubeAnswerBtn[lang]}</summary>
      <div class={page.moreBody}>
        <DraftNote draft={draft} lang={lang} />
        <Field id={`cube-by-${stage.id}`} label={st.engineerNameLabel[lang]}>
          <TextInput
            id={`cube-by-${stage.id}`}
            value={by}
            maxLength={160}
            onValue={(next) => draft.change({ by: next })}
          />
        </Field>
        <Field
          id={`cube-why-${stage.id}`}
          label={fl.cubeAnswerWhy[lang]}
          error={error || undefined}
        >
          <TextInput
            id={`cube-why-${stage.id}`}
            value={reason}
            maxLength={400}
            onValue={(next) => draft.change({ reason: next })}
          />
        </Field>
        <div>
          <Button size="sm" onClick={save}>
            {fl.save[lang]}
          </Button>
        </div>
      </div>
    </details>
  );
}

function LowCubeNotice(props: PourRecordsProps) {
  const { stage, lang } = props;
  if (!lowCube(stage)) return null;
  const answered = cubeAnswered(stage);
  return (
    <InlineAlert tone={answered ? 'warning' : 'danger'} role="status">
      <div class={page.stack} data-cube-low={answered ? 'answered' : 'open'}>
        <strong>{(answered ? fl.cubeAnswered : fl.cubeLowTitle)[lang]}</strong>
        <p>{lowCubeText(stage, lang)}</p>
        <p>{fl.cubeLimitNote[lang]}</p>
        {!answered && <CubeAnswerForm {...props} />}
      </div>
    </InlineAlert>
  );
}

/** 7 and 28 day strengths, asked for once the pour is finished. */
function CubeResultFields(props: PourRecordsProps) {
  const { stage, lang, onPatchStage } = props;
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
      <div class={flowCss.cubeFields}>
        <Field id={`grade-${stage.id}`} label={fl.gradeLabel[lang]} help={fl.gradeHelp[lang]}>
          <Select
            id={`grade-${stage.id}`}
            value={concreteGrade(stage)}
            options={gradeOptions(stage)}
            onValue={(grade) => onPatchStage((prev) => ({ ...prev, concreteGrade: grade }))}
          />
        </Field>
        {field('day7', st.cubeDay7[lang])}
        {field('day28', st.cubeDay28[lang])}
      </div>
      <LowCubeNotice key={lowCube(stage)?.value} {...props} />
      <p class={page.muted}>{st.cubeHelp[lang]}</p>
    </section>
  );
}

/** A grade from another version of the app stays in the list, so it is never lost. */
function gradeOptions(stage: SiteStage) {
  const grades: string[] = [...CONCRETE_GRADES];
  const own = concreteGrade(stage);
  return (grades.includes(own) ? grades : [own, ...grades]).map((value) => ({
    value,
    label: value,
  }));
}

/** The pour date decides when props come out, so it changes only with a name and a reason. */
function PourDateFix({ stage, lang, draftKey, onPatchStage }: PourRecordsProps) {
  const draft = useFormDraft(`pour-date:${draftKey}`, {
    date: stage.actualFinish ?? '',
    by: '',
    reason: '',
  });
  const { date, by, reason } = draft.values;
  const [error, setError] = useState('');
  if (stage.status !== 'done' || !isPour(stage) || !stage.actualFinish) return null;
  const old = stage.actualFinish;
  const save = () => {
    if (date > localTodayIso()) return setError(ms.futureDateError[lang]);
    if (by.trim().length < 3 || reason.trim().length < 5) return setError(st.overrideMissing[lang]);
    setError('');
    const change = `${st.dateChanged[lang]}: ${formatSiteDate(old, lang)} → ${formatSiteDate(date, lang)}. ${reason.trim()}`;
    const signed = { date: localTodayIso(), by: by.trim(), reason: change.slice(0, 500) };
    draft.clear();
    onPatchStage((prev) => ({
      ...prev,
      actualFinish: date,
      ...(prev.actualStart && prev.actualStart > date ? { actualStart: date } : {}),
      overrides: [...(prev.overrides ?? []), { ...signed, skipped: [] }],
    }));
  };
  return (
    <details class={page.more} data-pour-date="" open={draft.restored || undefined}>
      <summary>
        {st.fixDate[lang]}: {formatSiteDate(old, lang)}
      </summary>
      <div class={page.moreBody}>
        <DraftNote draft={draft} lang={lang} />
        <p class={page.muted}>{st.fixDateHint[lang]}</p>
        <Field id={`pour-date-${stage.id}`} label={st.actualFinishLabel[lang]}>
          <input
            id={`pour-date-${stage.id}`}
            type="date"
            class={css.dateInput}
            max={localTodayIso()}
            value={date}
            onInput={(e) => e.currentTarget.value && draft.change({ date: e.currentTarget.value })}
          />
        </Field>
        <Field id={`pour-by-${stage.id}`} label={st.engineerNameLabel[lang]}>
          <TextInput
            id={`pour-by-${stage.id}`}
            value={by}
            maxLength={160}
            onValue={(next) => draft.change({ by: next })}
          />
        </Field>
        <Field id={`pour-why-${stage.id}`} label={ms.reasonLabel[lang]}>
          <TextInput
            id={`pour-why-${stage.id}`}
            value={reason}
            maxLength={300}
            onValue={(next) => draft.change({ reason: next })}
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

/** What belongs to a finished pour: its date, its grade and its cube results. */
export function PourRecords(props: PourRecordsProps) {
  return (
    <>
      <PourDateFix key={props.stage.actualFinish} {...props} />
      <CubeResultFields {...props} />
    </>
  );
}
