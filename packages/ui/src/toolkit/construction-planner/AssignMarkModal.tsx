import type { DrawingMark, SiteStage } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import styles from './constructionPlanner.module.css';
import { defaultStageForMember, memberTypeLabel, stageTitleForId } from './drawingLinkHelpers.ts';
import type { MemberInput } from './memberDraft.ts';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { MemberType } from './types.ts';
import { usePlannerDialog } from './usePlannerDialog.ts';

export interface NewMemberSeed {
  label: string;
  memberType: MemberType;
  count: number;
  stageId?: string;
  mark: DrawingMark;
}

interface AssignMarkModalProps {
  mark: DrawingMark | null;
  members: MemberInput[];
  stages: SiteStage[];
  lang: SiteLanguage;
  onClose: () => void;
  onAssignExisting: (memberId: string, mark: DrawingMark) => Promise<void>;
  onStartNewMember: (seed: NewMemberSeed) => void;
}

function ExistingMemberForm({
  members,
  chosenId,
  setChosenId,
  busy,
  lang,
  onClose,
  onSubmit,
}: {
  members: MemberInput[];
  chosenId: string;
  setChosenId: (id: string) => void;
  busy: boolean;
  lang: SiteLanguage;
  onClose: () => void;
  onSubmit: () => void;
}) {
  if (members.length === 0) return <p>{dwgText(ds.noMembersYet, lang)}</p>;
  return (
    <>
      <label class={styles.formGroup}>
        <span class={styles.formLabel}>{dwgText(ds.chooseExistingPrompt, lang)}</span>
        <select
          class={styles.formSelect}
          value={chosenId || members[0]?.id}
          onChange={(e) => setChosenId(e.currentTarget.value)}
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label} ({memberTypeLabel(m.memberType, lang)} · {m.count.value})
            </option>
          ))}
        </select>
      </label>
      <div class={styles.conflictActions}>
        <Button variant="secondary" disabled={busy} onClick={onClose}>
          {dwgText(ds.closeSheetBtn, lang)}
        </Button>
        <Button variant="primary" disabled={busy} onClick={onSubmit}>
          {dwgText(ds.saveMarkBtn, lang)}
        </Button>
      </div>
    </>
  );
}

function NewMemberForm({
  stages,
  lang,
  onClose,
  onSubmit,
}: {
  stages: SiteStage[];
  lang: SiteLanguage;
  onClose: () => void;
  onSubmit: (label: string, memberType: MemberType, count: number, stageId?: string) => void;
}) {
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<MemberType>('column');
  const [newCount, setNewCount] = useState('1');
  const [newStage, setNewStage] = useState('');
  const needsFloorChoice = newType === 'column' && stages.length > 0 && !newStage;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <label class={styles.formGroup}>
        <span class={styles.formLabel}>{dwgText(ds.newNameLabel, lang)}</span>
        <input
          class={styles.formInput}
          type="text"
          value={newLabel}
          placeholder="C4"
          onInput={(e) => setNewLabel(e.currentTarget.value)}
        />
      </label>
      <div class={styles.formRowTwoCols}>
        <label class={styles.formGroup}>
          <span class={styles.formLabel}>{dwgText(ds.typeLabel, lang)}</span>
          <select
            class={styles.formSelect}
            value={newType}
            onChange={(e) => {
              const next = e.currentTarget.value as MemberType;
              setNewType(next);
              setNewStage(next === 'column' ? '' : defaultStageForMember(next));
            }}
          >
            {(['footing', 'column', 'beam', 'slab'] as const).map((t) => (
              <option key={t} value={t}>
                {memberTypeLabel(t, lang)}
              </option>
            ))}
          </select>
        </label>
        <label class={styles.formGroup}>
          <span class={styles.formLabel}>{dwgText(ds.newCountLabel, lang)}</span>
          <input
            class={styles.formInput}
            type="number"
            min="1"
            value={newCount}
            onInput={(e) => setNewCount(e.currentTarget.value)}
          />
        </label>
      </div>
      {stages.length > 0 && (
        <label class={styles.formGroup}>
          <span class={styles.formLabel}>{dwgText(ds.newStageLabel, lang)}</span>
          <select
            class={styles.formSelect}
            value={newStage}
            onChange={(e) => setNewStage(e.currentTarget.value)}
          >
            <option value="">
              {newType === 'column'
                ? lang === 'hi'
                  ? 'मंज़िल चुनें…'
                  : 'Choose floor…'
                : dwgText(ds.noStageLinked, lang)}
            </option>
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {stageTitleForId(stages, s.id, lang) ?? s.id}
              </option>
            ))}
          </select>
        </label>
      )}
      <div class={styles.conflictActions}>
        <Button variant="secondary" onClick={onClose}>
          {dwgText(ds.closeSheetBtn, lang)}
        </Button>
        <Button
          variant="primary"
          disabled={!newLabel.trim() || needsFloorChoice}
          onClick={() =>
            onSubmit(
              newLabel.trim(),
              newType,
              Math.max(1, Math.round(Number(newCount) || 1)),
              newStage || undefined,
            )
          }
        >
          {dwgText(ds.openInMemberFormBtn, lang)}
        </Button>
      </div>
    </div>
  );
}

export function AssignMarkModal({
  mark,
  members,
  stages,
  lang,
  onClose,
  onAssignExisting,
  onStartNewMember,
}: AssignMarkModalProps) {
  const [mode, setMode] = useState<'existing' | 'new'>(members.length > 0 ? 'existing' : 'new');
  const [chosenId, setChosenId] = useState<string>(members[0]?.id ?? '');
  const [busy, setBusy] = useState(false);

  const dialogRef = usePlannerDialog(Boolean(mark), () => {
    if (!busy) onClose();
  });

  if (!mark) return null;

  const submitExisting = async () => {
    const id = chosenId || members[0]?.id;
    if (!id) return;
    setBusy(true);
    try {
      await onAssignExisting(id, mark);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      ref={dialogRef}
      class={styles.modalOverlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-mark-title"
    >
      <div class={styles.modalDialog}>
        <div class={styles.modalHeader}>
          <h2 id="assign-mark-title">{dwgText(ds.assignModalTitle, lang)}</h2>
          <Button icon="x" variant="ghost" disabled={busy} onClick={onClose}>
            {dwgText(ds.closeSheetBtn, lang)}
          </Button>
        </div>

        <div class={styles.modalForm}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Button
              variant={mode === 'existing' ? 'primary' : 'secondary'}
              onClick={() => setMode('existing')}
            >
              {dwgText(ds.existingMemberTab, lang)}
            </Button>
            <Button
              variant={mode === 'new' ? 'primary' : 'secondary'}
              onClick={() => setMode('new')}
            >
              {dwgText(ds.newMemberTab, lang)}
            </Button>
          </div>

          {mode === 'existing' ? (
            <ExistingMemberForm
              members={members}
              chosenId={chosenId}
              setChosenId={setChosenId}
              busy={busy}
              lang={lang}
              onClose={onClose}
              onSubmit={() => void submitExisting()}
            />
          ) : (
            <NewMemberForm
              stages={stages}
              lang={lang}
              onClose={onClose}
              onSubmit={(label, memberType, count, stageId) => {
                onStartNewMember({ label, memberType, count, stageId, mark });
                onClose();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
