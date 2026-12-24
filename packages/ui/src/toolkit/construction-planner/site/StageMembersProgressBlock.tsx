import type { ConstructionProject } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import {
  appendDoneToProjectLinks,
  defaultStageForMember,
  removeDoneFromProjectLinks,
} from '../drawingLinkHelpers.ts';
import type { MemberProgressResult } from '../memberProgressAdapter.ts';
import { screenNumber } from '../quantityFormat.ts';
import type { StageLinkedMemberRow } from '../stageProgressHelpers.ts';
import { ev4Strings as ev4 } from './engineerStageStrings.ts';
import { formatTableDate, localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';

function MemberQuickWorkForm({
  lang,
  busy,
  onSaveDone,
}: {
  lang: SiteLanguage;
  busy: boolean;
  onSaveDone: (count: number, date: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [countInput, setCountInput] = useState('1');
  const [dateInput, setDateInput] = useState(localTodayIso);

  const submit = () => {
    const count = Math.round(Number(countInput));
    if (!Number.isInteger(count) || count < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) return;
    void onSaveDone(count, dateInput).then(() => {
      setOpen(false);
      setCountInput('1');
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => setOpen((v) => !v)}
        >
          {ev4.logWorkBtn[lang]}
        </Button>
      </div>
      {open && (
        <div class={css.stageInputsGrid} style={{ alignItems: 'end' }}>
          <label class={css.stageMetaLabel}>
            <span>{ev4.piecesLabel[lang]}</span>
            <input
              type="number"
              min="1"
              max="100000"
              class={css.dateInput}
              value={countInput}
              onInput={(e) => setCountInput(e.currentTarget.value)}
            />
          </label>
          <label class={css.stageMetaLabel}>
            <span>{ev4.dateLabel[lang]}</span>
            <input
              type="date"
              class={css.dateInput}
              value={dateInput}
              onInput={(e) => setDateInput(e.currentTarget.value)}
            />
          </label>
          <div>
            <Button type="button" variant="primary" disabled={busy} onClick={submit}>
              {ev4.saveWorkBtn[lang]}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function StageMembersProgressBlock({
  project,
  rows,
  progressResult,
  lang,
  busy,
  onUpdateProject,
  onOpenDrawingAt,
}: {
  project: ConstructionProject | null;
  rows: StageLinkedMemberRow[];
  progressResult: MemberProgressResult;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onOpenDrawingAt?: (drawingId: string, memberId?: string) => void;
}) {
  if (!project || rows.length === 0) return null;

  const logDone = async (memberId: string, count: number, date: string) => {
    if (!onUpdateProject) return;
    const target = rows.find((r) => r.member.id === memberId)?.member;
    const fallback = target ? defaultStageForMember(target.memberType) : undefined;
    await onUpdateProject((proj) => ({
      ...proj,
      memberLinks: appendDoneToProjectLinks(
        proj.memberLinks ?? [],
        memberId,
        { id: `d-${crypto.randomUUID().slice(0, 8)}`, date, count },
        fallback,
      ),
    }));
  };

  const undoDone = async (memberId: string, entryId: string) => {
    if (!onUpdateProject) return;
    await onUpdateProject((proj) => ({
      ...proj,
      memberLinks: removeDoneFromProjectLinks(proj.memberLinks ?? [], memberId, entryId),
    }));
  };

  return (
    <div class={css.stageSectionBlock}>
      <h4 class={css.stageSubheading}>{ev4.stageMembersHeading[lang]}</h4>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {rows.map((row) => (
          <StageMemberRowCard
            key={row.member.id}
            row={row}
            progressResult={progressResult}
            lang={lang}
            busy={busy}
            hasUpdater={Boolean(onUpdateProject)}
            onSaveDone={(c, d) => logDone(row.member.id, c, d)}
            onUndoDone={(entryId) => undoDone(row.member.id, entryId)}
            onOpenDrawingAt={onOpenDrawingAt}
          />
        ))}
      </div>
    </div>
  );
}

function StageMemberRowCard({
  row,
  progressResult,
  lang,
  busy,
  hasUpdater,
  onSaveDone,
  onUndoDone,
  onOpenDrawingAt,
}: {
  row: StageLinkedMemberRow;
  progressResult: MemberProgressResult;
  lang: SiteLanguage;
  busy: boolean;
  hasUpdater: boolean;
  onSaveDone: (count: number, date: string) => Promise<void>;
  onUndoDone: (entryId: string) => Promise<void>;
  onOpenDrawingAt?: (drawingId: string, memberId?: string) => void;
}) {
  const firstSheet = row.link?.marks[0]?.drawingId;
  const isUncalc = progressResult.uncalculatedMemberIds.includes(row.member.id);
  return (
    <div
      style={{
        padding: '10px',
        borderRadius: '8px',
        border: '1px solid var(--color-border)',
        background: 'var(--color-surface-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: '6px',
        }}
      >
        <strong>{row.member.label}</strong>
        <span>{ev4.stageDoneCountFmt(row.done, row.count, row.remaining, lang)}</span>
      </div>
      <p class={css.leadText} style={{ margin: 0 }}>
        {!row.calculated || isUncalc
          ? ev4.notCalculated[lang]
          : ev4.stageRemainFmt(
              screenNumber(row.concreteRemainingM3 ?? '0'),
              screenNumber(row.steelRemainingKg ?? '0', 0),
              lang,
            )}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
        {hasUpdater && <MemberQuickWorkForm lang={lang} busy={busy} onSaveDone={onSaveDone} />}
        {firstSheet && onOpenDrawingAt && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenDrawingAt(firstSheet, row.member.id)}
          >
            {ev4.openOnDrawing[lang]}
          </Button>
        )}
      </div>
      {(row.link?.done.length ?? 0) > 0 && hasUpdater && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {(row.link?.done ?? []).slice(-3).map((entry) => (
            <Button
              key={entry.id}
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => void onUndoDone(entry.id)}
            >
              {formatTableDate(entry.date, lang)} · +{entry.count} · {ev4.undoBtn[lang]}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
