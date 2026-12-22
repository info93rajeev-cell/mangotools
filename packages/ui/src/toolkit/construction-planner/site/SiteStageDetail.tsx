import type {
  ConstructionProject,
  MaterialMovement,
  SiteExpense,
  SiteStage,
} from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { TextInput } from '../../../primitives/inputs.tsx';
import type { MemberProgressResult } from '../memberProgressAdapter.ts';
import { stageMembersSummary } from '../stageProgressHelpers.ts';
import type { WorkspaceTab } from '../types.ts';
import { ev4Strings as ev4 } from './engineerStageStrings.ts';
import {
  StageChecksBlock,
  StageLinkedRecords,
  StageProgressBlock,
} from './SiteStageLinkedPanel.tsx';
import { StageMembersProgressBlock } from './StageMembersProgressBlock.tsx';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { defaultWaitDays, type SiteStageRecord } from './stageDependencies.ts';
import { useStageDetailController } from './useStageDetail.ts';

interface SiteStageDetailProps {
  stage: SiteStageRecord;
  project?: ConstructionProject | null;
  memberProgress?: MemberProgressResult;
  allStages: SiteStage[];
  storeys: number;
  todayIso: string;
  materials: MaterialMovement[];
  expenses: SiteExpense[];
  lang: SiteLanguage;
  busy: boolean;
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void;
  onOpenTab: (tab: WorkspaceTab) => void;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onOpenDrawingAt?: (drawingId: string, memberId?: string) => void;
}

type DetailCtrl = ReturnType<typeof useStageDetailController>;

function TimingAndEngineerBlock({
  stage,
  c,
  busy,
  lang,
}: {
  stage: SiteStageRecord;
  c: DetailCtrl;
  busy: boolean;
  lang: SiteLanguage;
}) {
  const isHold = c.template?.hold === true;
  const showWaitField = defaultWaitDays(stage.templateId) > 0 || stage.waitDays !== undefined;
  return (
    <div class={css.stageSectionBlock}>
      <div class={css.stageInputsGrid}>
        <Field id={`dur-${stage.id}`} label={st.durationOverrideLabel[lang]}>
          <TextInput
            id={`dur-${stage.id}`}
            inputMode="numeric"
            value={c.durationInput}
            onValue={(v) => {
              c.setDurationInput(v);
              c.setTimingSaved(false);
            }}
          />
        </Field>
        {showWaitField && (
          <Field
            id={`wait-${stage.id}`}
            label={st.waitDaysLabel[lang]}
            help={st.waitDaysHelp[lang]}
          >
            <TextInput
              id={`wait-${stage.id}`}
              inputMode="numeric"
              value={c.waitInput}
              onValue={(v) => {
                c.setWaitInput(v);
                c.setTimingSaved(false);
              }}
            />
          </Field>
        )}
      </div>
      {(isHold || stage.templateId === 'prop-removal') && (
        <Field id={`eng-${stage.id}`} label={st.engineerNameLabel[lang]}>
          <TextInput
            id={`eng-${stage.id}`}
            value={c.engineerInput}
            placeholder={st.engineerNamePlaceholder[lang]}
            onValue={(v) => {
              c.setEngineerInput(v);
              c.setTimingSaved(false);
              c.setActionError('');
            }}
          />
        </Field>
      )}
      {c.timingError && (
        <InlineAlert tone="danger" role="alert">
          <p>{c.timingError}</p>
        </InlineAlert>
      )}
      {c.timingSaved && (
        <p class={css.leadText} role="status">
          {st.timingSavedMsg[lang]}
        </p>
      )}
      <div>
        <Button variant="secondary" disabled={busy} onClick={c.handleSaveTiming}>
          {st.saveTimingBtn[lang]}
        </Button>
      </div>
    </div>
  );
}

function StageActionControls({
  stage,
  c,
  busy,
  lang,
  onPatchStage,
}: {
  stage: SiteStageRecord;
  c: DetailCtrl;
  busy: boolean;
  lang: SiteLanguage;
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void;
}) {
  return (
    <>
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
      {c.actionError && (
        <InlineAlert tone="danger" role="alert">
          <p>{c.actionError}</p>
        </InlineAlert>
      )}
      <div class={css.stageActionsRow}>
        {(stage.status === 'not-started' || stage.status === 'blocked') && (
          <Button
            variant="primary"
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
        {stage.status === 'done' && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() =>
              onPatchStage((p) => {
                const next = { ...p, status: 'in-progress' as const };
                delete next.actualFinish;
                return next;
              })
            }
          >
            {st.reopenStageBtn[lang]}
          </Button>
        )}
      </div>
    </>
  );
}

function unfinishedStageNames(rows: ReturnType<typeof stageMembersSummary>): string[] {
  return rows
    .filter((row) => row.remaining > 0)
    .map((row) => `${row.member.label} (${row.remaining})`);
}

export function SiteStageDetail({
  stage,
  project = null,
  memberProgress = { available: false, uncalculatedMemberIds: [] },
  allStages,
  storeys,
  todayIso,
  materials,
  expenses,
  lang,
  busy,
  onPatchStage,
  onOpenTab,
  onUpdateProject,
  onOpenDrawingAt,
}: SiteStageDetailProps) {
  const stageMembers = stageMembersSummary(project, stage.id, memberProgress);
  const c = useStageDetailController(
    stage,
    allStages,
    storeys,
    todayIso,
    lang,
    onPatchStage,
    unfinishedStageNames(stageMembers),
  );
  return (
    <div class={css.stageDetailBody}>
      {c.template?.hold && (
        <InlineAlert tone="warning" role="note">
          <p>{s.holdStageWarning[lang]}</p>
        </InlineAlert>
      )}
      <StageMembersProgressBlock
        project={project}
        rows={stageMembers}
        progressResult={memberProgress}
        lang={lang}
        busy={busy}
        onUpdateProject={onUpdateProject}
        onOpenDrawingAt={onOpenDrawingAt}
      />
      <StageChecksBlock
        stage={stage}
        checks={c.template?.checks ?? []}
        lang={lang}
        disabled={busy}
        onToggleCheck={(checkId) => {
          c.setActionError('');
          onPatchStage((p) => ({
            ...p,
            checksDone: p.checksDone.includes(checkId)
              ? p.checksDone.filter((id) => id !== checkId)
              : [...p.checksDone, checkId],
          }));
        }}
      />
      <StageProgressBlock stage={stage} lang={lang} busy={busy} onPatchStage={onPatchStage} />
      <TimingAndEngineerBlock stage={stage} c={c} busy={busy} lang={lang} />
      <Field id={`note-${stage.id}`} label={st.stageNoteLabel[lang]}>
        <TextInput
          id={`note-${stage.id}`}
          value={c.noteInput}
          placeholder={st.stageNotePlaceholder[lang]}
          onValue={(val) => {
            c.setNoteInput(val);
            onPatchStage((p) => {
              const next = { ...p };
              if (val.trim()) next.note = val.slice(0, 500);
              else delete next.note;
              return next;
            });
          }}
        />
      </Field>
      <StageActionControls
        stage={stage}
        c={c}
        busy={busy}
        lang={lang}
        onPatchStage={onPatchStage}
      />
      <StageLinkedRecords
        stageId={stage.id}
        materials={materials}
        expenses={expenses}
        lang={lang}
        onOpenTab={onOpenTab}
      />
    </div>
  );
}
