import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { BarInputs } from './BarInputs.tsx';
import evCss from './engineerMemberBbs.module.css';
import { MemberInputs } from './MemberInputs.tsx';
import { MemberRightColumn } from './MemberRightColumn.tsx';
import { draftFromMember, type MemberDraft } from './memberDraft.ts';
import styles from './memberEditor.module.css';
import { drawingLinksForMember } from './memberPreviewHelper.ts';
import type { MemberNotice } from './memberValidation.ts';
import { currentRevision } from './projectModel.ts';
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

export function MemberEditor({
  planner: p,
  initialType = 'footing',
  lang = 'en',
}: {
  planner: Planner;
  initialType?: MemberType;
  lang?: SiteLanguage;
}) {
  const { draft, busy, message, errors, warnings, resetDraft, updateDraft, run, setDraft } =
    useMemberForm(p, initialType);
  const revision = currentRevision(p.project);

  return (
    <section class={`${evCss.studioSection} no-print`} aria-label={memberStr('title', lang)}>
      {!p.project ? (
        <div class={evCss.cardPanel}>
          <h2>{memberStr('title', lang)}</h2>
          <p>{memberStr('noProject', lang)}</p>
        </div>
      ) : (
        <div class={evCss.twoColGrid}>
          <div class={evCss.cardPanel}>
            <div class={evCss.cardHeaderRow}>
              <div class={evCss.cardHeaderLead}>
                <span class={evCss.blueIconBox}>
                  <Icon name="sliders-horizontal" />
                </span>
                <h2>{studioText(ev3Ui.selectedMemberHeading, lang)}</h2>
              </div>
              {draft.id && (
                <h3 style={{ margin: 0, fontSize: '0.9375rem' }}>
                  {memberStr('editing', lang)} {draft.label}
                </h3>
              )}
            </div>

            <MemberQuickSwitchStrip
              planner={p}
              draft={draft}
              lang={lang}
              onSelectDraft={(next) => {
                updateDraft(next);
                focusEditor();
              }}
            />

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
                members={revision?.members ?? []}
                lang={lang}
                busy={busy}
                error={errors.find((e) => e.key === 'bar-review')?.message}
              />
              <label class={styles.confirm}>
                <input
                  type="checkbox"
                  checked={draft.confirmed}
                  disabled={busy}
                  onChange={(e) => setDraft({ ...draft, confirmed: e.currentTarget.checked })}
                />
                {memberStr('confirm', lang)}
              </label>
              <MemberWarningsBox warnings={warnings} lang={lang} />
              <div class={styles.actions}>
                <Button variant="primary" type="submit" disabled={busy || !draft.confirmed}>
                  {busy ? memberStr('calculating', lang) : memberStr('calculate', lang)}
                </Button>
                <Button type="button" disabled={busy} onClick={() => updateDraft(resetDraft())}>
                  {memberStr('newMember', lang)}
                </Button>
              </div>
            </form>
            <p role="status">{message}</p>
            <p class={evCss.mutedNote}>{memberStr('draftNotice', lang)}</p>
            <p class={evCss.mutedNote}>{memberStr('notice', lang)}</p>
            <p class={evCss.mutedNote}>{memberStr('unsupported', lang)}</p>
          </div>

          <MemberRightColumn
            project={p.project}
            revision={revision}
            draft={draft}
            busy={busy}
            lang={lang}
            onSelectMember={(next) => {
              updateDraft(next);
              focusEditor();
            }}
            onRemoveMember={(id) => void run(id)}
            onOpenDrawing={p.openDrawingAt}
            onOpenDrawings={() => p.setActiveTab('drawings')}
          />
        </div>
      )}
    </section>
  );
}
