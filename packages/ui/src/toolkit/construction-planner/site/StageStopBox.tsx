import type { SiteStage } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, TextInput } from '../../../primitives/inputs.tsx';
import { concreteGrade, cubeLimits, lowCubeText } from './cubeResult.ts';
import { DraftNote } from './DraftNote.tsx';
import { isValidQuantity } from './labourActions.ts';
import { plainNumber } from './moneyInput.ts';
import page from './ownerPage.module.css';
import type { DetailCtrl } from './SiteStageActions.tsx';
import { OpenFirstList } from './StageReadyPanel.tsx';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import { siteStageStrings as st } from './siteStageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import { useFormDraft } from './useFormDraft.ts';

/** The stop itself. An engineer can answer for it in writing; a slab younger than 7 days has no way past. */
export function StageStopBox({
  c,
  busy,
  lang,
  draftKey,
  role,
  onOpenStage,
}: {
  c: DetailCtrl;
  busy: boolean;
  lang: SiteLanguage;
  /** Names the project and the stage, so an unfinished answer is kept. */
  draftKey: string;
  role?: SiteRole | undefined;
  onOpenStage: (stageId: string) => void;
}) {
  const draft = useFormDraft(`stop:${draftKey}`, { by: '', reason: '', cube: '' });
  const { by, reason, cube } = draft.values;
  const [error, setError] = useState('');
  const { stop } = c;
  if (!stop) return null;
  const pour = stop.slab ?? {};
  // The buttons below name the open stages. Waiting days and cube numbers are said only here.
  const onButtons = stop.first.map((stage) => lowCubeText(stage, lang, role));
  const names = stop.names.filter((name) => !onButtons.includes(name));
  const strongEnough = cubeLimits(pour).props;
  const save = () => {
    if (by.trim().length < 3 || reason.trim().length < 5) return setError(st.overrideMissing[lang]);
    if (stop.needsCube && !isValidQuantity(cube)) return setError(st.overrideCubeMissing[lang]);
    if (stop.needsCube && !stop.slab?.concreteGrade) return setError(fl.gradeOfSlabFirst[lang]);
    if (stop.needsCube && Number(plainNumber(cube)) < strongEnough)
      return setError(fl.cubePropsLowFmt(concreteGrade(pour), strongEnough, lang));
    draft.clear();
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
        {names.length > 0 && <p>{names.join(', ')}</p>}
        <OpenFirstList first={stop.first} lang={lang} role={role} onOpenStage={onOpenStage} />
        {stop.skipped.length > 0 && (
          <details open={draft.restored || undefined}>
            <summary>{st.overrideBtn[lang]}</summary>
            <div class={page.moreBody}>
              <DraftNote draft={draft} lang={lang} />
              <p>{st.overrideHint[lang]}</p>
              <Field id="cp-stop-by" label={st.engineerNameLabel[lang]}>
                <TextInput
                  id="cp-stop-by"
                  value={by}
                  maxLength={160}
                  onValue={(next) => draft.change({ by: next })}
                />
              </Field>
              <Field id="cp-stop-reason" label={st.overrideReason[lang]}>
                <TextInput
                  id="cp-stop-reason"
                  value={reason}
                  maxLength={400}
                  onValue={(next) => draft.change({ reason: next })}
                />
              </Field>
              {stop.needsCube && (
                <Field id="cp-stop-cube" label={st.overrideCube[lang]}>
                  <NumberField
                    id="cp-stop-cube"
                    value={cube}
                    onValue={(next) => draft.change({ cube: next })}
                  />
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
