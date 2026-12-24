import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { BarInputs } from './BarInputs.tsx';
import { CardIcon } from './CardIcon.tsx';
import evCss from './engineerMemberBbs.module.css';
import { MemberInputs } from './MemberInputs.tsx';
import { MemberRightColumn } from './MemberRightColumn.tsx';
import { draftFromMember, type MemberDraft } from './memberDraft.ts';
import styles from './memberEditor.module.css';
import { drawingLinksForMember } from './memberPreviewHelper.ts';
import type { MemberNotice } from './memberValidation.ts';
import { currentRevision } from './projectModel.ts';
import { SavedParts } from './SavedParts.tsx';
import { ev3Ui, memberStr, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { MemberType } from './types.ts';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';
import { focusEditor, useMemberForm } from './useMemberForm.ts';

type Planner = ReturnType<typeof useConstructionPlanner>;

function MemberQuickSwitchStrip({
  planner: p,
  draft,
  lang,
  onSelectDraft,
}: {
  planner: Planner;
  draft: MemberDraft;
  lang: SiteLanguage;
  onSelectDraft: (next: MemberDraft) => void;
}) {
  const members = currentRevision(p.project)?.members ?? [];
  const linked = drawingLinksForMember(p.project, draft.id);
  if (!members.length && !linked.length) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {members.length > 0 && (
        <div class={evCss.quickRow}>
          <span class={evCss.quickLabel}>{studioText(ev3Ui.quickSwitchLabel, lang)}</span>
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              class={evCss.chipBtn}
              aria-pressed={draft.id === m.id}
              onClick={() => onSelectDraft(draftFromMember(m))}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
      {draft.id && (
        <div class={evCss.quickRow}>
          <span class={evCss.quickLabel}>{studioText(ev3Ui.linkedSheetsLabel, lang)}</span>
          {linked.length === 0 ? (
            <span class={evCss.savedSub}>{studioText(ev3Ui.notMarkedYet, lang)}</span>
          ) : (
            linked.map((chip) => (
              <button
                key={chip.drawingId}
                type="button"
                class={evCss.chipBtn}
                onClick={() => p.openDrawingAt(chip.drawingId, draft.id)}
              >
                <Icon name="file-text" />
                <span>
                  {chip.sheetNumber} · {studioText(ev3Ui.viewOnDrawingBtn, lang)}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function MemberWarningsBox({ warnings, lang }: { warnings: MemberNotice[]; lang: SiteLanguage }) {
  if (!warnings.length) return null;
  return (
    <section aria-label={memberStr('warningSummary', lang)}>
      <p>{memberStr('warningSummary', lang)}</p>
      <ul>
        {warnings.map((warning) => (
          <li key={warning.key}>
            {memberStr(warning.key as Parameters<typeof memberStr>[0], lang)}: {warning.message}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Says plainly whether the form holds a saved part or a new one. */
function EditorTitle({ draft, lang }: { draft: MemberDraft; lang: SiteLanguage }) {
  if (draft.id)
    return (
      <h2 class={styles.title}>
        {studioText(ev3Ui.editPartHeading, lang)}: {draft.label}
      </h2>
    );
  return (
    <div>
      <h2 class={styles.title}>
        <CardIcon name="hard-hat" />
        {studioText(ev3Ui.newPartHeading, lang)}
      </h2>
      <p class={evCss.mutedNote}>{studioText(ev3Ui.newPartHint, lang)}</p>
    </div>
  );
}

function MemberStatusLine({
  message,
  canUndo,
  busy,
  lang,
  onUndo,
}: {
  message: string;
  canUndo: boolean;
  busy: boolean;
  lang: SiteLanguage;
  onUndo: () => void;
}) {
  return (
    <p role="status">
      {message}
      {canUndo && (
        <>
          {' '}
          <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={onUndo}>
            {lang === 'hi' ? 'वापस लाएँ' : 'Undo'}
          </Button>
        </>
      )}
    </p>
  );
}

function NoProjectCard({ lang }: { lang: SiteLanguage }) {
  return (
    <div class={evCss.cardPanel}>
      <h2>{memberStr('title', lang)}</h2>
      <p>{memberStr('noProject', lang)}</p>
    </div>
  );
}

function ConfirmInputs({
  confirmed,
  busy,
  lang,
  onChange,
}: {
  confirmed: boolean;
  busy: boolean;
  lang: SiteLanguage;
  onChange: (confirmed: boolean) => void;
}) {
  return (
    <label class={styles.confirm}>
      <input
        type="checkbox"
        checked={confirmed}
        disabled={busy}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
      {memberStr('confirm', lang)}
    </label>
  );
}

function EditorActions({
  busy,
  confirmed,
  lang,
  onNew,
}: {
  busy: boolean;
  confirmed: boolean;
  lang: SiteLanguage;
  onNew: () => void;
}) {
  return (
    <div class={styles.actions}>
      <Button variant="primary" type="submit" icon="chart-column" disabled={busy || !confirmed}>
        {memberStr(busy ? 'calculating' : 'calculate', lang)}
      </Button>
      <Button type="button" icon="plus" disabled={busy} onClick={onNew}>
        {memberStr('newMember', lang)}
      </Button>
    </div>
  );
}

function EditorForm({
  form,
  members,
  lang,
}: {
  form: ReturnType<typeof useMemberForm>;
  members: NonNullable<ReturnType<typeof currentRevision>>['members'];
  lang: SiteLanguage;
}) {
  const { draft, busy, errors, warnings, resetDraft, updateDraft, run, setDraft } = form;
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void run();
      }}
    >
      <MemberInputs
        draft={draft}
        setDraft={updateDraft}
        disabled={busy}
        errors={errors}
        warnings={warnings}
        lang={lang}
      />
      <BarInputs
        draft={draft}
        change={updateDraft}
        members={members}
        lang={lang}
        busy={busy}
        error={errors.find((e) => e.key === 'bar-review')?.message}
      />
      <ConfirmInputs
        confirmed={draft.confirmed}
        busy={busy}
        lang={lang}
        onChange={(confirmed) => setDraft({ ...draft, confirmed })}
      />
      <MemberWarningsBox warnings={warnings} lang={lang} />
      <EditorActions
        busy={busy}
        confirmed={draft.confirmed}
        lang={lang}
        onNew={() => updateDraft(resetDraft())}
      />
    </form>
  );
}

export function MemberEditor({
  planner: p,
  initialType = 'footing',
  lang = 'en',
}: {
  planner: Planner;
  initialType?: MemberType;
  lang?: SiteLanguage;
}) {
  const f = useMemberForm(p, initialType);
  const { draft, busy, message, updateDraft, run } = f;
  const revision = currentRevision(p.project);
  const openPart = (next: typeof draft) => {
    updateDraft(next);
    focusEditor();
  };

  return (
    <section class={`${evCss.studioSection} no-print`} aria-label={memberStr('title', lang)}>
      {!p.project ? (
        <NoProjectCard lang={lang} />
      ) : (
        <div class={evCss.twoColGrid}>
          <div class={evCss.cardPanel}>
            <EditorTitle draft={draft} lang={lang} />
            <MemberQuickSwitchStrip
              planner={p}
              draft={draft}
              lang={lang}
              onSelectDraft={openPart}
            />

            <EditorForm form={f} members={revision?.members ?? []} lang={lang} />
            <MemberStatusLine
              message={message}
              canUndo={f.canUndoRemove}
              busy={busy}
              lang={lang}
              onUndo={() => void f.undoRemove()}
            />
            {(['draftNotice', 'notice', 'unsupported'] as const).map((key) => (
              <p key={key} class={evCss.mutedNote}>
                {memberStr(key, lang)}
              </p>
            ))}
          </div>

          <MemberRightColumn revision={revision} draft={draft} lang={lang} />
        </div>
      )}
      {p.project && (
        <SavedParts
          project={p.project}
          revision={revision}
          busy={busy}
          lang={lang}
          onSelectMember={openPart}
          onRemoveMember={(id) => void run(id)}
          onOpenDrawing={p.openDrawingAt}
        />
      )}
    </section>
  );
}
