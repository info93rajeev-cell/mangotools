import { Icon } from '../../primitives/Icon.tsx';
import styles from './constructionPlanner.module.css';
import {
  BeamIsoGraphic,
  ColumnIsoGraphic,
  FootingIsoGraphic,
  SlabIsoGraphic,
} from './isometricGraphics.tsx';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { ProjectSummaryMetrics } from './types.ts';

interface ProjectSummaryCardProps {
  metrics: ProjectSummaryMetrics;
  sitePortion: string;
  lang?: SiteLanguage;
  onChangePortion: (portion: string) => void;
}

function SummaryMetricsList({
  metrics,
  lang,
}: {
  metrics: ProjectSummaryMetrics;
  lang: SiteLanguage;
}) {
  const isDraft = metrics.status === 'Draft';
  const statusText = engineerText(isDraft ? es.statusDraft : es.statusInProgress, lang);
  return (
    <div class={styles.metricsList}>
      <div class={styles.metricRow}>
        <span class={styles.metricIcon}>
          <Icon name="table-2" />
        </span>
        <span class={styles.metricLabel}>{engineerText(es.totalMembersLabel, lang)}</span>
        <span class={styles.metricValue}>{metrics.totalMembers}</span>
      </div>
      <div class={styles.metricRow}>
        <span class={styles.metricIcon}>
          <Icon name="file-text" />
        </span>
        <span class={styles.metricLabel}>{engineerText(es.pendingDrawingsLabel, lang)}</span>
        <span class={styles.metricValue}>{metrics.pendingDrawings}</span>
      </div>
      <div class={styles.metricRow}>
        <span class={styles.metricIcon}>
          <Icon name="clock" />
        </span>
        <span class={styles.metricLabel}>{engineerText(es.lastRevisionLabel, lang)}</span>
        <span class={styles.metricDate}>{metrics.lastRevision}</span>
      </div>
      <div class={styles.metricRow}>
        <span class={styles.metricIcon}>
          <Icon name="circle-check" />
        </span>
        <span class={styles.metricLabel}>{engineerText(es.projectStatusLabel, lang)}</span>
        <span class={isDraft ? styles.statusBadgeDraft : styles.statusBadgeGreen}>
          {statusText}
        </span>
      </div>
    </div>
  );
}

function MemberCardsGrid2x2({
  metrics,
  lang,
}: {
  metrics: ProjectSummaryMetrics;
  lang: SiteLanguage;
}) {
  const nos = engineerText(es.nosUnit, lang);
  return (
    <div class={styles.memberCardsGrid2x2}>
      <div class={styles.memberCardTile}>
        <div class={styles.memberCardInfo}>
          <span class={styles.memberCardTypeRow}>
            <span class={styles.memberTileDot} />
            <span class={styles.memberCardType}>{engineerText(es.footingsTitle, lang)}</span>
          </span>
          <span class={styles.memberCardQty}>
            {metrics.footingsCount} <small>{nos}</small>
          </span>
        </div>
        <div class={styles.memberTileGraphicWrap}>
          <FootingIsoGraphic />
        </div>
      </div>

      <div class={styles.memberCardTile}>
        <div class={styles.memberCardInfo}>
          <span class={styles.memberCardTypeRow}>
            <span class={styles.memberTileDot} />
            <span class={styles.memberCardType}>{engineerText(es.columnsTitle, lang)}</span>
          </span>
          <span class={styles.memberCardQty}>
            {metrics.columnsCount} <small>{nos}</small>
          </span>
        </div>
        <div class={styles.memberTileGraphicWrap}>
          <ColumnIsoGraphic />
        </div>
      </div>

      <div class={styles.memberCardTile}>
        <div class={styles.memberCardInfo}>
          <span class={styles.memberCardTypeRow}>
            <span class={styles.memberTileDot} />
            <span class={styles.memberCardType}>{engineerText(es.beamsTitle, lang)}</span>
          </span>
          <span class={styles.memberCardQty}>
            {metrics.beamsCount} <small>{nos}</small>
          </span>
        </div>
        <div class={styles.memberTileGraphicWrap}>
          <BeamIsoGraphic />
        </div>
      </div>

      <div class={styles.memberCardTile}>
        <div class={styles.memberCardInfo}>
          <span class={styles.memberCardTypeRow}>
            <span class={styles.memberTileDot} />
            <span class={styles.memberCardType}>{engineerText(es.slabsTitle, lang)}</span>
          </span>
          <span class={styles.memberCardQty}>
            {metrics.slabsCount} <small>{engineerText(es.zonesUnit, lang)}</small>
          </span>
        </div>
        <div class={styles.memberTileGraphicWrap}>
          <SlabIsoGraphic />
        </div>
      </div>
    </div>
  );
}

export function ProjectSummaryCard({
  metrics,
  sitePortion,
  lang = 'en',
  onChangePortion,
}: ProjectSummaryCardProps) {
  return (
    <section class={styles.summaryCard} aria-labelledby="summary-heading">
      <div class={styles.cardHeader}>
        <div class={styles.cardHeaderTitle}>
          <span class={styles.cardIconBlue}>
            <Icon name="layers" />
          </span>
          <h2 id="summary-heading" class={styles.cardTitle}>
            {engineerText(es.projectSummaryTitle, lang)}
          </h2>
        </div>
        <div class={styles.summaryPortionWrap}>
          <div class={styles.selectWrap}>
            <select
              class={styles.formSelectCompact}
              value={sitePortion}
              onChange={(e) => onChangePortion((e.target as HTMLSelectElement).value)}
              aria-label={engineerText(es.sitePortionLabel, lang)}
            >
              <option value="">{engineerText(es.selectPortionPlaceholder, lang)}</option>
              <option value="Site A / Block 1">{engineerText(es.portionBlockA, lang)}</option>
              <option value="Site B / Block 2">{engineerText(es.portionBlockB, lang)}</option>
              <option value="Main Tower">{engineerText(es.portionMainTower, lang)}</option>
              <option value="Entire Site">{engineerText(es.portionEntireSite, lang)}</option>
              <option value="Entire Project">{engineerText(es.portionEntireProject, lang)}</option>
            </select>
            <span class={styles.selectArrow}>
              <Icon name="chevron-down" />
            </span>
          </div>
        </div>
      </div>

      <div class={styles.summaryTopRow}>
        <SummaryMetricsList metrics={metrics} lang={lang} />
      </div>

      <MemberCardsGrid2x2 metrics={metrics} lang={lang} />
      <p>{engineerText(es.portionNotice, lang)}</p>
    </section>
  );
}
