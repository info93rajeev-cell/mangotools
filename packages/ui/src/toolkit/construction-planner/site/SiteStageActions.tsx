import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { TextInput } from '../../../primitives/inputs.tsx';
import { ev4Strings as ev4 } from './engineerStageStrings.ts';
import { StageReadyPanel, StageUndoStart } from './StageReadyPanel.tsx';
import { StageOverrideNotes, StageStopBox } from './StageStopBox.tsx';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { reopenStage } from './stageActions.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import { type SiteStageRecord, stageFullName } from './stageDependencies.ts';
import { type FlowSite, nextOpenStage, stageReadiness } from './stageOrder.ts';
import type { useStageDetailController } from './useStageDetail.ts';

export type DetailCtrl = ReturnType<typeof useStageDetailController>;

/** Sits right above the action button, because a missing name is what most often stops a finish. */
export function StageEngineerField({
  stage,
  c,
  lang,
  onPatchStage,
}: {
  stage: SiteStageRecord;
  c: DetailCtrl;
  lang: SiteLanguage;
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void;
}) {
  if (!c.template?.hold && stage.templateId !== 'prop-removal') return null;
  const missing = c.actionError !== '' && !c.engineerInput.trim();
  return (
    <Field
      id={`eng-${stage.id}`}
      label={st.engineerNameLabel[lang]}
      help={(stage.status === 'done' ? st.lockedNote : st.engineerNameHelp)[lang]}
    >
      <TextInput
        id={`eng-${stage.id}`}
        value={c.engineerInput}
        disabled={stage.status === 'done'}
        invalid={missing}
        placeholder={st.engineerNamePlaceholder[lang]}
        onValue={(v) => {
          c.setEngineerInput(v);
          // Kept at once, because the 3D pour check looks for the name before this stage ends.
          if (stage.status !== 'done')
            onPatchStage((prev) => {
              const { holdPointConfirmedBy: _, ...rest } = prev;
              const name = v.trim().slice(0, 500);
              return name ? { ...rest, holdPointConfirmedBy: name } : rest;
            });
          c.setTimingSaved(false);
          c.setActionError('');
        }}
      />
    </Field>
  );
}

export function StageActionControls({
  stage,
  c,
  busy,
  lang,
  onPatchStage,
  flow,
  draftKey,
  onOpenStage,
  role,
}: {
  stage: SiteStageRecord;
  c: DetailCtrl;
  busy: boolean;
  lang: SiteLanguage;
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void;
  flow: FlowSite;
  /** Names the project and the stage, so an unfinished answer is kept. */
  draftKey: string;
  onOpenStage: (stageId: string) => void;
  role?: SiteRole;
}) {
  const next = nextOpenStage(flow.stages, stage.id, flow);
  const ready = stage.status === 'not-started' ? stageReadiness(stage, flow) : null;
  const asked = c.stop !== null || c.pendingStartNames.length > 0;
  return (
    <>
      {ready && !asked && (
        <StageReadyPanel ready={ready} lang={lang} role={role} onOpenStage={onOpenStage} />
      )}
      {c.pendingStartNames.length > 0 && (
        <InlineAlert tone="warning" title={st.predecessorWarningTitle[lang]} role="alert">
          <p>{c.pendingStartNames.join(', ')}</p>
          <div class={css.modeCluster}>
            <Button variant="secondary" disabled={busy} onClick={c.commitStart}>
              {st.startAnywayBtn[lang]}
            </Button>
            <Button variant="ghost" onClick={() => c.setPendingStartNames([])}>
              {s.cancelWizardBtn[lang]}
            </Button>
          </div>
        </InlineAlert>
      )}
      {c.pendingFinishNames.length > 0 && (
        <InlineAlert tone="warning" title={ev4.unfinishedWarnTitle[lang]} role="alert">
          <p>{c.pendingFinishNames.join(', ')}</p>
          <div class={css.modeCluster}>
            <Button variant="secondary" disabled={busy} onClick={c.commitFinish}>
              {ev4.finishAnywayBtn[lang]}
            </Button>
            <Button variant="ghost" onClick={() => c.setPendingFinishNames([])}>
              {ev4.cancelBtn[lang]}
            </Button>
          </div>
        </InlineAlert>
      )}
      <StageStopBox {...{ c, busy, lang, draftKey, role, onOpenStage }} />
      <StageOverrideNotes stage={stage} lang={lang} />
      {c.actionError && (
        <InlineAlert tone="danger" role="alert">
          <p>{c.actionError}</p>
        </InlineAlert>
      )}
      <div class={css.stageActionsRow}>
        {(stage.status === 'not-started' || stage.status === 'blocked') && (
          <Button
            variant={ready && ready.state !== 'ready' ? 'secondary' : 'primary'}
            class={css.primaryCta}
            disabled={busy}
            onClick={c.handleStartClick}
          >
            {stage.status === 'blocked' ? st.resumeStageBtn[lang] : st.startStageBtn[lang]}
          </Button>
        )}
        {stage.status === 'in-progress' && (
          <>
            <Button
              variant="primary"
              class={css.primaryCta}
              disabled={busy}
              onClick={c.handleFinishClick}
            >
              {st.finishStageBtn[lang]}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => onPatchStage((p) => ({ ...p, status: 'blocked' }))}
            >
              {st.markBlockedBtn[lang]}
            </Button>
          </>
        )}
        {stage.status === 'done' && next && (
          <Button variant="primary" class={css.primaryCta} onClick={() => onOpenStage(next.id)}>
            {st.openNextStage[lang]}: {stageFullName(next, lang, role)}
          </Button>
        )}
        {stage.status === 'done' && (
          <Button variant="secondary" disabled={busy} onClick={() => onPatchStage(reopenStage)}>
            {st.reopenStageBtn[lang]}
          </Button>
        )}
      </div>
      <StageUndoStart {...{ stage, busy, lang, role, onPatchStage }} />
    </>
  );
}
