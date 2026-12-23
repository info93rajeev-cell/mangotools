import type {
  ConstructionProject,
  MaterialMovement,
  SiteExpense,
  SiteStage,
} from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { TextInput } from '../../../primitives/inputs.tsx';
import type { MemberProgressResult } from '../memberProgressAdapter.ts';
import { stageMembersSummary } from '../stageProgressHelpers.ts';
import type { WorkspaceTab } from '../types.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { type DetailCtrl, StageActionControls, StageEngineerField } from './SiteStageActions.tsx';
import {
  StageChecksBlock,
  StageLinkedRecords,
  StageProgressBlock,
} from './SiteStageLinkedPanel.tsx';
import { StageMembersProgressBlock } from './StageMembersProgressBlock.tsx';
import { CubeResultFields } from './StageStopBox.tsx';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { type SiteRole, stageReferences } from './stageCatalogEngineer.ts';
import { defaultWaitDays, type SiteStageRecord } from './stageDependencies.ts';
import { stagePartProgress } from './stageParts.ts';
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
  onOpenStage: (stageId: string) => void;
}

function showsWait(stage: SiteStageRecord): boolean {
  return defaultWaitDays(stage.templateId) > 0 || stage.waitDays !== undefined;
}

function TimingBlock({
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
        {showsWait(stage) && (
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

function toggledChecks(done: string[], id: string): string[] {
  return done.includes(id) ? done.filter((item) => item !== id) : [...done, id];
}

function unfinishedStageNames(rows: ReturnType<typeof stageMembersSummary>): string[] {
  return rows
    .filter((row) => row.remaining > 0)
    .map((row) => `${row.member.label} (${row.remaining})`);
}

function unfinishedParts(project: ConstructionProject | null, stage: SiteStageRecord): string[] {
  const pending = stagePartProgress(project, stage)?.pending ?? [];
  const marks = pending.slice(0, 5).map((part) => `3D ${part.mark}`);
  return pending.length > 5 ? [...marks, `+${pending.length - 5}`] : marks;
}

/** The 3D record beside the stage, so the two can never disagree without anybody seeing it. */
function StagePartsLine({
  stage,
  project,
  lang,
  onOpenTab,
}: Pick<SiteStageDetailProps, 'stage' | 'lang' | 'onOpenTab'> & {
  project: ConstructionProject | null;
}) {
  const parts = stagePartProgress(project, stage);
  if (!parts) return null;
  const done = parts.total - parts.pending.length;
  const differs = (stage.status === 'done') !== (parts.pending.length === 0);
  return (
    <p class={page.payLine} data-stage-parts={differs ? 'differs' : 'same'}>
      <span>
        {pg.in3d[lang]}: {done}/{parts.total}
        {differs && ` · ${(parts.pending.length ? pg.in3dPending : pg.in3dAllDone)[lang]}`}
      </span>
      <Button size="sm" onClick={() => onOpenTab('model-3d')}>
        {pg.open3d[lang]}
      </Button>
    </p>
  );
}

function StageIntro({
  hold,
  templateId,
  role,
  lang,
}: {
  hold: boolean;
  templateId: string;
  role: SiteRole | undefined;
  lang: SiteLanguage;
}) {
  const refs = stageReferences(templateId, role);
  return (
    <>
      {hold && (
        <p class={page.hold} role="note">
          <Icon name="triangle-alert" />
          <span>{s.holdStageWarning[lang]}</span>
        </p>
      )}
      {refs && (
        <p class={css.leadText}>
          <strong>{st.codeRefsLabel[lang]}:</strong> {refs}. {st.codeRefsNote[lang]}
        </p>
      )}
    </>
  );
}

function StageNoteField({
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
  return (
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
  );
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
  onOpenStage,
}: SiteStageDetailProps) {
  const role = project?.site?.role;
  const stageMembers = stageMembersSummary(project, stage.id, memberProgress);
  const c = useStageDetailController(
    stage,
    allStages,
    storeys,
    todayIso,
    lang,
    onPatchStage,
    [...unfinishedStageNames(stageMembers), ...unfinishedParts(project, stage)],
    role,
  );
  const progress = (
    <StageProgressBlock
      stage={stage}
      lang={lang}
      busy={busy}
      onPatchStage={onPatchStage}
      onFinish={c.handleFinishClick}
    />
  );
  return (
    <div class={css.stageDetailBody}>
      <StageIntro
        hold={c.template?.hold === true}
        templateId={stage.templateId}
        role={role}
        lang={lang}
      />
      <div class={page.detail}>
        <div class={page.stack}>
          <StageChecksBlock
            stage={stage}
            checks={c.template?.checks ?? []}
            lang={lang}
            disabled={busy || stage.status === 'done'}
            onToggleCheck={(checkId) => {
              c.setActionError('');
              onPatchStage((p) => ({ ...p, checksDone: toggledChecks(p.checksDone, checkId) }));
            }}
          />
          <StagePartsLine stage={stage} project={project} lang={lang} onOpenTab={onOpenTab} />
          <CubeResultFields stage={stage} lang={lang} onPatchStage={onPatchStage} />
          <StageEngineerField stage={stage} c={c} lang={lang} />
          <StageActionControls
            stage={stage}
            c={c}
            busy={busy}
            lang={lang}
            onPatchStage={onPatchStage}
            allStages={allStages}
            onOpenStage={onOpenStage}
            role={role}
          />
        </div>
        <div class={page.stack}>
          {(stage.status === 'in-progress' || stage.status === 'blocked') && progress}
          <StageMembersProgressBlock
            project={project}
            rows={stageMembers}
            progressResult={memberProgress}
            lang={lang}
            busy={busy}
            onUpdateProject={onUpdateProject}
            onOpenDrawingAt={onOpenDrawingAt}
          />
          {/* The wait before props come out is a safety value, so it is never folded away. */}
          <details class={page.more} open={stage.templateId === 'prop-removal' || undefined}>
            <summary>{pg.more[lang]}</summary>
            <div class={page.moreBody}>
              {stage.status === 'done' && progress}
              <TimingBlock stage={stage} c={c} busy={busy} lang={lang} />
              <StageNoteField stage={stage} c={c} lang={lang} onPatchStage={onPatchStage} />
              <StageLinkedRecords
                stageId={stage.id}
                materials={materials}
                expenses={expenses}
                lang={lang}
                onOpenTab={onOpenTab}
              />
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
