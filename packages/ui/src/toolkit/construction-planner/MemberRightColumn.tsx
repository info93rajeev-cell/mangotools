import type { ConstructionProject } from '@mangotools/runtime';
import { Icon } from '../../primitives/Icon.tsx';
import { CardIcon } from './CardIcon.tsx';
import { memberDimensionSummary } from './drawingLinkHelpers.ts';
import evCss from './engineerMemberBbs.module.css';
import type { MemberDraft } from './memberDraft.ts';
import { draftToSketchInput, isSketchReady } from './memberPreviewHelper.ts';
import { QuantityValue } from './QuantityValue.tsx';
import { SectionSketchSvg } from './SectionSketchSvg.tsx';
import { ev3Ui, memberStr, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

type Revision = ConstructionProject['revisions'][number];

export function MemberRightColumn({
  revision,
  draft,
  lang,
}: {
  revision: Revision | undefined;
  draft: MemberDraft;
  lang: SiteLanguage;
}) {
  const previewMember = draftToSketchInput(draft);
  const previewDims = memberDimensionSummary(previewMember);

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
              <dt>
                <CardIcon name="refresh-cw" tone="blue" />
                {memberStr('revision', lang)}
              </dt>
              <dd>{revision.revisionNumber}</dd>
            </div>
            <div class={evCss.kpiTile}>
              <dt>
                <CardIcon name="box" tone="green" />
                {memberStr('volume', lang)}
              </dt>
              <dd>
                <QuantityValue value={revision.calculationOutput.totalConcreteVolumeM3} />
              </dd>
            </div>
            <div class={evCss.kpiTile}>
              <dt>
                <CardIcon name="weight" tone="amber" />
                {memberStr('steel', lang)}
              </dt>
              <dd>
                <QuantityValue
                  value={revision.calculationOutput.totalRebarWeightKg}
                  decimals={1}
                  grouped
                />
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
    </div>
  );
}
