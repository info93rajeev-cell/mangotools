import { Icon } from '../../primitives/Icon.tsx';
import styles from './constructionPlanner.module.css';
import {
  BeamIsoGraphic,
  ColumnIsoGraphic,
  FootingIsoGraphic,
  SlabIsoGraphic,
} from './isometricGraphics.tsx';
import { formatPlannerDate } from './quantityFormat.ts';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { RecentWorkItem } from './types.ts';

interface RecentWorkCardProps {
  items: RecentWorkItem[];
  lang?: SiteLanguage;
  onOpenItem: (item: RecentWorkItem) => void;
}

function MemberTypeIcon({ type }: { type: RecentWorkItem['memberType'] }) {
  switch (type) {
    case 'footing':
      return <FootingIsoGraphic className={styles.tableRowSvg} />;
    case 'column':
      return <ColumnIsoGraphic className={styles.tableRowSvg} />;
    case 'beam':
      return <BeamIsoGraphic className={styles.tableRowSvg} />;
    case 'slab':
      return <SlabIsoGraphic className={styles.tableRowSvg} />;
  }
}

function memberTypeLabel(type: RecentWorkItem['memberType'], lang: SiteLanguage): string {
  switch (type) {
    case 'footing':
      return engineerText(es.footingsTitle, lang);
    case 'column':
      return engineerText(es.columnsTitle, lang);
    case 'beam':
      return engineerText(es.beamsTitle, lang);
    case 'slab':
      return engineerText(es.slabsTitle, lang);
  }
}

function RecentTableRow({
  row,
  lang,
  onOpen,
}: {
  row: RecentWorkItem;
  lang: SiteLanguage;
  onOpen: (item: RecentWorkItem) => void;
}) {
  const isCalc = row.status === 'Calculated';
  const statusLabel = engineerText(isCalc ? es.statusCalculated : es.statusDraft, lang);
  return (
    <tr>
      <td class={styles.itemNameCell}>
        <span class={styles.rowGraphicWrap}>
          <MemberTypeIcon type={row.memberType} />
        </span>
        <span class={styles.rowItemName}>{row.name}</span>
      </td>
      <td>
        <span class={`${styles.typeBadge} ${styles[`typeBadge_${row.memberType}`]}`}>
          {memberTypeLabel(row.memberType, lang)}
        </span>
      </td>
      <td class={styles.rowPortion}>{row.portion}</td>
      <td class={styles.rowDate}>{formatPlannerDate(row.lastUpdated)}</td>
      <td>
        <span class={isCalc ? styles.statusBadgeGreen : styles.statusBadgeBlue}>{statusLabel}</span>
      </td>
      <td class={styles.rowActionCell}>
        <button type="button" class={styles.openItemBtn} onClick={() => onOpen(row)}>
          {engineerText(es.actionOpen, lang)}
        </button>
      </td>
    </tr>
  );
}

export function RecentWorkCard({ items, lang = 'en', onOpenItem }: RecentWorkCardProps) {
  return (
    <section class={styles.recentWorkCard} aria-labelledby="recent-work-heading">
      <div class={styles.cardHeader}>
        <div class={styles.cardHeaderTitle}>
          <span class={styles.cardIconBlue}>
            <Icon name="clock" />
          </span>
          <div>
            <h2 id="recent-work-heading" class={styles.cardTitle}>
              {engineerText(es.recentTitle, lang)}
            </h2>
            <p class={styles.cardSubtitle}>{engineerText(es.recentSubtitle, lang)}</p>
          </div>
        </div>
      </div>

      <section
        class={styles.tableResponsiveWrap}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard access is required for horizontal scrolling.
        tabIndex={0}
        aria-label={engineerText(es.recentTitle, lang)}
      >
        <table class={styles.recentTable}>
          <thead>
            <tr>
              <th scope="col">{engineerText(es.colItemMember, lang)}</th>
              <th scope="col">{engineerText(es.colType, lang)}</th>
              <th scope="col">{engineerText(es.colPortion, lang)}</th>
              <th scope="col">{engineerText(es.colLastUpdated, lang)}</th>
              <th scope="col">{engineerText(es.colStatus, lang)}</th>
              <th scope="col">{engineerText(es.colAction, lang)}</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} class={styles.emptyTableNotice}>
                  {engineerText(es.emptyRecent, lang)}
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <RecentTableRow key={row.id} row={row} lang={lang} onOpen={onOpenItem} />
              ))
            )}
          </tbody>
        </table>
      </section>
    </section>
  );
}
