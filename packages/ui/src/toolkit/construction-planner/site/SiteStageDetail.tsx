import type {
  ConstructionProject,
  MaterialMovement,
  SiteExpense,
  SiteStage,
} from '@mangotools/runtime';
import type { ComponentChildren } from 'preact';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { TextInput } from '../../../primitives/inputs.tsx';
import type { MemberProgressResult } from '../memberProgressAdapter.ts';
import { partTitle } from '../model/partLabels.ts';
import { stageMembersSummary } from '../stageProgressHelpers.ts';
import type { WorkspaceTab } from '../types.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { PourRecords } from './PourRecords.tsx';
import { type DetailCtrl, StageActionControls, StageEngineerField } from './SiteStageActions.tsx';
import {
  StageChecksBlock,
  StageLinkedRecords,
  StageProgressBlock,
} from './SiteStageLinkedPanel.tsx';
import { StageMembersProgressBlock } from './StageMembersProgressBlock.tsx';
import { StagePartsLine } from './StagePartsLine.tsx';
import { StageProof } from './StageProof.tsx';
import { StageTestRecordBlock } from './StageTestRecord.tsx';
import { formatSiteDate } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { type SiteRole, stageReferences } from './stageCatalogEngineer.ts';
import { stageChecks, toggleTick } from './stageChecks.ts';
import { defaultWaitDays, type SiteStageRecord } from './stageDependencies.ts';
import { stageFlowStrings as fl, stageDraftKey } from './stageFlowStrings.ts';
import { pipePhotoCount, stagePartProgress } from './stageParts.ts';
import { tradeStageStrings as tt } from './tradeStageStrings.ts';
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
  /** Planned first and last day of this stage, for the slip. */
  dates?: { start: string; finish: string } | null;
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
            help={(stage.templateId === 'prop-removal' ? st.waitDaysHelp : fl.waitHelp)[lang]}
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

function unfinishedStageNames(rows: ReturnType<typeof stageMembersSummary>): string[] {
  return rows
    .filter((row) => row.remaining > 0)
    .map((row) => `${row.member.label} (${row.remaining})`);
}

function unfinishedParts(
  project: ConstructionProject | null,
  stage: SiteStageRecord,
  lang: SiteLanguage,
): string[] {
  const pending = stagePartProgress(project, stage)?.pending ?? [];
  const rooms = project?.buildModel?.rooms ?? [];
  const marks = pending.slice(0, 5).map((part) => `3D ${partTitle(part, rooms, lang)}`);
  return pending.length > 5 ? [...marks, `+${pending.length - 5}`] : marks;
}

/** A finished stage says who checked it. An open one says that somebody must. */
function HoldLine({
  stage,
  lang,
  role,
}: {
  stage: SiteStageRecord;
  lang: SiteLanguage;
  role?: SiteRole;
}) {
  if (stage.status !== 'done')
    return (
      <p class={page.hold} role="note">
        <Icon name="triangle-alert" />
        <span>
          {role === 'engineer' ? s.holdStageWarningEngineer[lang] : s.holdStageWarning[lang]}
        </span>
      </p>
    );
  if (!stage.holdPointConfirmedBy) return null;
  const day = stage.actualFinish ? `, ${formatSiteDate(stage.actualFinish, lang)}` : '';
  return (
    <p class={css.leadText} role="note" data-checked-by="">
      <Icon name="check" /> {tt.checkedBy[lang]}: {stage.holdPointConfirmedBy}
      {day}
    </p>
  );
}

function StageIntro({
  hold,
  stage,
  role,
  lang,
}: {
  hold: boolean;
  stage: SiteStageRecord;
  role: SiteRole | undefined;
  lang: SiteLanguage;
}) {
  const refs = stageReferences(stage.templateId, role);
  return (
    <>
      {hold && <HoldLine stage={stage} lang={lang} role={role} />}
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

function MoreDetails(
  props: Pick<SiteStageDetailProps, 'busy' | 'materials' | 'expenses' | 'onOpenTab'> & {
    own: Pick<SiteStageDetailProps, 'stage' | 'lang' | 'onPatchStage'>;
    c: DetailCtrl;
    progress: ComponentChildren;
  },
) {
  const { own, c, busy, progress, materials, expenses, onOpenTab } = props;
  const { stage, lang } = own;
  // The wait before props come out is a safety value, so it is never folded away.
  return (
    <details class={page.more} open={stage.templateId === 'prop-removal' || undefined}>
      <summary>{pg.more[lang]}</summary>
      <div class={page.moreBody}>
        {stage.status === 'done' && progress}
        <TimingBlock stage={stage} c={c} busy={busy} lang={lang} />
        <StageNoteField {...own} c={c} />
        <StageLinkedRecords stageId={stage.id} {...{ materials, expenses, lang, onOpenTab }} />
      </div>
    </details>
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
  dates = null,
}: SiteStageDetailProps) {
  const role = project?.site?.role;
  const own = { stage, lang, onPatchStage };
  const draftKey = stageDraftKey(project?.id, stage.id);
  const wallsCarrySlab = project?.buildModel?.wallsCarrySlab;
  const stageMembers = stageMembersSummary(project, stage.id, memberProgress);
  const c = useStageDetailController(
    stage,
    allStages,
    storeys,
    todayIso,
    lang,
    onPatchStage,
    [...unfinishedStageNames(stageMembers), ...unfinishedParts(project, stage, lang)],
    role,
    project?.buildModel,
  );
  const photos = pipePhotoCount(project, stage);
  const flow = { stages: allStages, todayIso, wallsCarrySlab };
  const progress = <StageProgressBlock {...own} busy={busy} onFinish={c.handleFinishClick} />;
  return (
    <div class={css.stageDetailBody}>
      <StageIntro hold={c.template?.hold === true} stage={stage} role={role} lang={lang} />
      <div class={page.detail}>
        <div class={page.stack}>
          <StageChecksBlock
            stage={stage}
            checks={stageChecks(stage, c.template)}
            notes={photos === null ? {} : { photos: `${tt.photosIn3d[lang]}: ${photos}` }}
            lang={lang}
            disabled={busy || stage.status === 'done'}
            onToggleCheck={(checkId) => {
              c.setActionError('');
              onPatchStage((p) => ({ ...p, checksDone: toggleTick(p.checksDone, checkId) }));
            }}
          />
          <StagePartsLine {...{ stage, project, lang, onOpenTab }} rows={stageMembers} />
          <PourRecords {...own} draftKey={draftKey} />
          <StageTestRecordBlock key={stage.id} {...own} role={role} />
          <StageEngineerField {...own} c={c} />
          <StageActionControls {...own} {...{ c, busy, flow, draftKey, onOpenStage, role }} />
        </div>
        <div class={page.stack}>
          {project?.site && (
            <StageProof
              {...own}
              {...{ busy, flow, dates }}
              projectName={project.name}
              site={project.site}
            />
          )}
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
          <MoreDetails {...{ own, c, busy, progress, materials, expenses, onOpenTab }} />
        </div>
      </div>
    </div>
  );
}
