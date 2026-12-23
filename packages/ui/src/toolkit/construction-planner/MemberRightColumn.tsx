import type { ConstructionProject } from '@mangotools/runtime';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { barText } from './barStrings.ts';
import { memberDimensionSummary, memberTypeLabel } from './drawingLinkHelpers.ts';
import { EmptyMembers } from './EmptyMembers.tsx';
import evCss from './engineerMemberBbs.module.css';
import { draftFromMember, type MemberDraft, type MemberInput } from './memberDraft.ts';
import { draftToSketchInput, drawingLinksForMember, isSketchReady } from './memberPreviewHelper.ts';
import { QuantityValue } from './QuantityValue.tsx';
import { formatQuantity } from './quantityFormat.ts';
import { SectionSketchSvg } from './SectionSketchSvg.tsx';
import { ev3Ui, memberStr, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

type Revision = ConstructionProject['revisions'][number];

function SavedMemberRow({
  project,
  member,
  calcRow,
  busy,
  lang,
  onCopy,
  onSelect,
  onRemove,
  onOpenDrawing,
}: {
  project: ConstructionProject | null;
  member: MemberInput;
  calcRow?: NonNullable<Revision['calculationOutput']>['members'][number];
  busy: boolean;
  lang: SiteLanguage;
  onCopy: () => void;
  onSelect: () => void;
  onRemove: () => void;
  onOpenDrawing: (drawingId: string, memberId: string) => void;
}) {
  const sheets = drawingLinksForMember(project, member.id);
  return (
    <li class={evCss.savedCard}>
      <div class={evCss.savedMeta}>
        <strong>
          {member.label} · {memberTypeLabel(member.memberType, lang)} ({member.count.value})
        </strong>
        <span class={evCss.savedSub}>{memberDimensionSummary(member).size}</span>
        {member.memberType === 'slab' && !member.mainBarsRunAlong && (
          <strong>{barText('confirm', lang)}</strong>
        )}
        {calcRow && (
          <span class={evCss.savedSub}>
            {formatQuantity(calcRow.totalConcreteVolumeM3, 3)} m³ ·{' '}
            {formatQuantity(calcRow.totalRebarWeightKg, 3)} kg
          </span>
        )}
        {sheets.length > 0 && (
          <div class={evCss.savedActions}>
            {sheets.map((s) => (
              <button
                key={s.drawingId}
                type="button"
                class={evCss.chipBtn}
                onClick={() => onOpenDrawing(s.drawingId, member.id)}
              >
                <Icon name="file-text" />
                <span>{s.sheetNumber}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div class={evCss.savedActions}>
        <Button type="button" variant="secondary" disabled={busy} onClick={onSelect}>
          {memberStr('edit', lang)} {member.label}
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onCopy}>
          {barText('copy', lang)} {member.label}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={onRemove}>
          {memberStr('remove', lang)} {member.label}
        </Button>
      </div>
    </li>
  );
}

export function MemberRightColumn({
  project,
  revision,
  draft,
  busy,
  lang,
  onSelectMember,
  onRemoveMember,
  onOpenDrawing,
  onOpenDrawings,
}: {
  project: ConstructionProject | null;
  revision: Revision | undefined;
  draft: MemberDraft;
  busy: boolean;
  lang: SiteLanguage;
  onSelectMember: (next: MemberDraft) => void;
  onRemoveMember: (memberId: string) => void;
  onOpenDrawing: (drawingId: string, memberId: string) => void;
  onOpenDrawings?: () => void;
}) {
  const previewMember = draftToSketchInput(draft);
  const previewDims = memberDimensionSummary(previewMember);
  const members = revision?.members ?? [];
  const calcMap = new Map((revision?.calculationOutput?.members ?? []).map((c) => [c.memberId, c]));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
      {revision?.calculationOutput && (
        <section class={evCss.cardPanel} aria-label={studioText(ev3Ui.kpiSummaryHeading, lang)}>
          <div class={evCss.cardHeaderRow}>
            <div class={evCss.cardHeaderLead}>
              <span class={evCss.blueIconBox}>
                <Icon name="chart-column" />
              </span>
              <h3 class={evCss.panelHeading}>{studioText(ev3Ui.kpiSummaryHeading, lang)}</h3>
            </div>
            <span class={evCss.badgeSuccess}>✓</span>
          </div>
          <dl class={evCss.kpiGrid}>
            <div class={evCss.kpiTile}>
              <dt>{memberStr('revision', lang)}</dt>
              <dd>{revision.revisionNumber}</dd>
            </div>
            <div class={evCss.kpiTile}>
              <dt>{memberStr('volume', lang)}</dt>
              <dd>
                <QuantityValue value={revision.calculationOutput.totalConcreteVolumeM3} />
              </dd>
            </div>
            <div class={evCss.kpiTile}>
              <dt>{memberStr('steel', lang)}</dt>
              <dd>
                <QuantityValue value={revision.calculationOutput.totalRebarWeightKg} />
              </dd>
            </div>
          </dl>
        </section>
      )}

      <section class={evCss.cardPanel} aria-label={studioText(ev3Ui.livePreviewHeading, lang)}>
        <div class={evCss.cardHeaderRow}>
          <div class={evCss.cardHeaderLead}>
            <span class={evCss.blueIconBox}>
              <Icon name="box" />
            </span>
            <h3 class={evCss.panelHeading}>{studioText(ev3Ui.livePreviewHeading, lang)}</h3>
          </div>
          <span class={evCss.savedSub}>{studioText(ev3Ui.livePreviewSub, lang)}</span>
        </div>
        <div class={evCss.sketchCard}>
          {isSketchReady(draft) ? (
            <>
              <SectionSketchSvg member={previewMember} lang={lang} />
              <p class={evCss.mutedNote}>
                {previewDims.size} · {previewDims.bars}
              </p>
            </>
          ) : (
            <p class={evCss.mutedNote}>{studioText(ev3Ui.livePreviewEmpty, lang)}</p>
          )}
        </div>
      </section>

      <section class={evCss.cardPanel} aria-label={memberStr('savedMembers', lang)}>
        <div class={evCss.cardHeaderRow}>
          <div class={evCss.cardHeaderLead}>
            <span class={evCss.blueIconBox}>
              <Icon name="layers" />
            </span>
            <h3 class={evCss.panelHeading}>{memberStr('savedMembers', lang)}</h3>
          </div>
        </div>
        {!members.length ? (
          <EmptyMembers
            text={memberStr('noMembers', lang)}
            {...{ project, lang, onOpenDrawings }}
          />
        ) : (
          <ul class={evCss.savedList}>
            {members.map((member) => (
              <SavedMemberRow
                key={member.id}
                project={project}
                member={member}
                calcRow={calcMap.get(member.id)}
                busy={busy}
                lang={lang}
                onCopy={() => onSelectMember({ ...draftFromMember(member), id: '', label: '' })}
                onSelect={() => onSelectMember(draftFromMember(member))}
                onRemove={() => onRemoveMember(member.id)}
                onOpenDrawing={onOpenDrawing}
              />
            ))}
          </ul>
        )}
        <p class={evCss.mutedNote}>{memberStr('review', lang)}</p>
      </section>
    </div>
  );
}
