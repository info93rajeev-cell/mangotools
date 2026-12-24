import type { ConstructionProject, MemberSiteLink } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import {
  memberDimensionSummary,
  memberProgressInfo,
  memberTypeLabel,
  stageTitleForId,
} from './drawingLinkHelpers.ts';
import wsCss from './drawingWorkspaceLayout.module.css';
import type { MemberInput } from './memberDraft.ts';
import type { MemberProgressResult } from './memberProgressAdapter.ts';
import { screenNumber } from './quantityFormat.ts';
import { SectionSketchSvg } from './SectionSketchSvg.tsx';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import { formatTableDate } from './site/siteFormat.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import { usePlannerDialog } from './usePlannerDialog.ts';

interface SelectedPartPanelProps {
  project: ConstructionProject | null;
  member: MemberInput | null;
  link: MemberSiteLink | undefined;
  progressResult: MemberProgressResult;
  lang: SiteLanguage;
  mobileSheetOpen: boolean;
  onCloseMobileSheet: () => void;
  onEditMember: (member: MemberInput) => void;
  onViewBbs: () => void;
  onLogDone: (memberId: string, count: number, date: string) => Promise<void>;
  onUndoDone: (memberId: string, entryId: string) => Promise<void>;
}

function todayLocalIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function progressSummaryText(
  done: number,
  count: number,
  remaining: number,
  calculated: boolean,
  lang: SiteLanguage,
): string {
  const counts =
    lang === 'hi'
      ? `${count} में से ${done} पूरे, ${remaining} बाकी`
      : `${done} of ${count} done, ${remaining} remaining`;
  return calculated ? counts : `${counts} · ${dwgText(ds.notCalculatedYet, lang)}`;
}

function PartLogSection({
  memberId,
  link,
  lang,
  busy,
  onSaveEntry,
  onUndoDone,
}: {
  memberId: string;
  link: MemberSiteLink | undefined;
  lang: SiteLanguage;
  busy: boolean;
  onSaveEntry: (count: number, date: string) => void;
  onUndoDone: (memberId: string, entryId: string) => Promise<void>;
}) {
  const [loggingOpen, setLoggingOpen] = useState(false);
  const [doneCount, setDoneCount] = useState('1');
  const [doneDate, setDoneDate] = useState(todayLocalIso);

  const submitDone = () => {
    const count = Math.round(Number(doneCount));
    if (!Number.isInteger(count) || count < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(doneDate)) return;
    onSaveEntry(count, doneDate);
    setLoggingOpen(false);
    setDoneCount('1');
  };

  return (
    <>
      <Button variant="primary" icon="check" onClick={() => setLoggingOpen((open) => !open)}>
        {dwgText(ds.logWorkBtn, lang)}
      </Button>
      {loggingOpen && (
        <div class={wsCss.logBox}>
          <label>
            <span>{dwgText(ds.doneCountInputLabel, lang)}</span>
            <input
              type="number"
              min="1"
              max="100000"
              class={wsCss.filterSelect}
              value={doneCount}
              onInput={(e) => setDoneCount(e.currentTarget.value)}
            />
          </label>
          <label>
            <span>{dwgText(ds.doneDateLabel, lang)}</span>
            <input
              type="date"
              class={wsCss.filterSelect}
              value={doneDate}
              onInput={(e) => setDoneDate(e.currentTarget.value)}
            />
          </label>
          <Button variant="primary" disabled={busy} onClick={submitDone}>
            {dwgText(ds.saveWorkBtn, lang)}
          </Button>
        </div>
      )}
      {(link?.done.length ?? 0) > 0 && (
        <div class={wsCss.logBox}>
          <strong style={{ fontSize: '0.8125rem' }}>{dwgText(ds.recentLogsTitle, lang)}</strong>
          {(link?.done ?? []).slice(-3).map((entry) => (
            <div key={entry.id} class={wsCss.logRow}>
              <span>
                {formatTableDate(entry.date, lang)} · +{entry.count}
              </span>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => void onUndoDone(memberId, entry.id)}
              >
                {dwgText(ds.undoBtn, lang)}
              </Button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function SelectedPartContent({
  project,
  member,
  link,
  progressResult,
  lang,
  mobileSheetOpen,
  onCloseMobileSheet,
  onEditMember,
  onViewBbs,
  onLogDone,
  onUndoDone,
}: SelectedPartPanelProps & { member: MemberInput }) {
  const [busy, setBusy] = useState(false);
  const dims = memberDimensionSummary(member);
  const stageText = stageTitleForId(project?.site?.stages ?? [], link?.stageId, lang);
  const progress = memberProgressInfo(member, link, progressResult);
  const calcRow = progressResult.available
    ? progressResult.output.members.find((m) => m.memberId === member.id)
    : undefined;

  return (
    <>
      <div class={wsCss.cardHeaderRow}>
        <div class={wsCss.cardHeaderLead}>
          <span class={wsCss.blueIconBox}>
            <Icon name="box" />
          </span>
          <h3 id="selected-part-heading" class={wsCss.panelHeading}>
            {member.label}
          </h3>
        </div>
        {mobileSheetOpen && (
          <Button variant="ghost" icon="x" onClick={onCloseMobileSheet}>
            {dwgText(ds.closeSheetBtn, lang)}
          </Button>
        )}
      </div>

      <div class={wsCss.sketchBox}>
        <SectionSketchSvg member={member} lang={lang} />
        <p class={wsCss.manualNote}>{dwgText(ds.sketchCaption, lang)}</p>
      </div>

      <dl class={wsCss.specsGrid}>
        <dt>{dwgText(ds.typeLabel, lang)}</dt>
        <dd>{memberTypeLabel(member.memberType, lang)}</dd>
        <dt>{dwgText(ds.sizeLabel, lang)}</dt>
        <dd>{dims.size}</dd>
        <dt>{dwgText(ds.barsLabel, lang)}</dt>
        <dd>{dims.bars}</dd>
        <dt>{dwgText(ds.countLabel, lang)}</dt>
        <dd>{member.count.value}</dd>
        <dt>{dwgText(ds.stageLabel, lang)}</dt>
        <dd>{stageText ?? dwgText(ds.noStageLinked, lang)}</dd>
        <dt>{dwgText(ds.progressLabel, lang)}</dt>
        <dd>
          {progressSummaryText(
            progress.done,
            progress.count,
            progress.remaining,
            progress.calculated,
            lang,
          )}
          {calcRow && (
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              {screenNumber(calcRow.concreteRemainingM3)} m³ ·{' '}
              {screenNumber(calcRow.steelRemainingKg)} kg {dwgText(ds.stateRemaining, lang)}
            </div>
          )}
        </dd>
      </dl>

      <div class={wsCss.actionStack}>
        <div class={wsCss.actionRowTwo}>
          <Button
            variant="secondary"
            icon="sliders-horizontal"
            onClick={() => onEditMember(member)}
          >
            {dwgText(ds.editBtn, lang)}
          </Button>
          <Button variant="secondary" icon="layers" onClick={onViewBbs}>
            {dwgText(ds.viewBbsBtn, lang)}
          </Button>
        </div>
        <PartLogSection
          memberId={member.id}
          link={link}
          lang={lang}
          busy={busy}
          onSaveEntry={(count, date) => {
            setBusy(true);
            void onLogDone(member.id, count, date).finally(() => setBusy(false));
          }}
          onUndoDone={onUndoDone}
        />
      </div>
    </>
  );
}

export function SelectedPartPanel(props: SelectedPartPanelProps) {
  const { member, lang, mobileSheetOpen, onCloseMobileSheet } = props;

  if (!member) {
    return (
      <aside
        class={`${wsCss.cardPanel} ${wsCss.desktopPartOrder}`}
        aria-labelledby="selected-part-heading"
      >
        <div class={wsCss.cardHeaderRow}>
          <div class={wsCss.cardHeaderLead}>
            <span class={wsCss.blueIconBox}>
              <Icon name="box" />
            </span>
            <h3 id="selected-part-heading" class={wsCss.panelHeading}>
              {dwgText(ds.selectedPartTitle, lang)}
            </h3>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          {dwgText(ds.tapPartPrompt, lang)}
        </p>
      </aside>
    );
  }

  const sheet = usePlannerDialog(mobileSheetOpen, onCloseMobileSheet);
  if (mobileSheetOpen) {
    return (
      <>
        <button
          type="button"
          class={wsCss.mobileBottomSheetBackdrop}
          aria-label={dwgText(ds.closeSheetBtn, lang)}
          onClick={onCloseMobileSheet}
        />
        <div
          ref={sheet}
          class={`${wsCss.cardPanel} ${wsCss.desktopPartOpen}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="selected-part-heading"
        >
          <SelectedPartContent {...props} member={member} />
        </div>
      </>
    );
  }

  return (
    <aside
      class={`${wsCss.cardPanel} ${wsCss.desktopPartOrder}`}
      aria-labelledby="selected-part-heading"
    >
      <SelectedPartContent {...props} member={member} />
    </aside>
  );
}
