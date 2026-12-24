import { Button } from '../../primitives/Button.tsx';
import { InlineAlert } from '../../primitives/feedback.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import styles from './constructionPlanner.module.css';
import {
  ArchBlueprint,
  DetailsBlueprint,
  SectionBlueprint,
  StructBlueprint,
} from './DrawingBlueprints.tsx';
import { drawingGroupStatus } from './drawingGroupStatus.ts';
import css from './drawingPackage.module.css';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import { projectStrings as pt } from './site/projectStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { DrawingCategory, SheetMetadata } from './types.ts';

interface DrawingPackageCardProps {
  sheets: SheetMetadata[];
  lang?: SiteLanguage;
  onOpenUpload: () => void;
  onViewCategory: (cat: DrawingCategory) => void;
  /** Opens the drawings page, where the type of a sheet is set. */
  onOpenDrawings?: () => void;
}

interface GroupBoxProps {
  id: DrawingCategory;
  title: string;
  sheets: SheetMetadata[];
  lang: SiteLanguage;
  onView: () => void;
  children: preact.JSX.Element;
}

function DrawingGroupBox({ id, title, sheets, lang, onView, children }: GroupBoxProps) {
  const hasSheets = sheets.length > 0;
  const isUploaded = hasSheets && sheets.every((sheet) => sheet.status === 'Uploaded');
  const preview = sheets.slice(0, 4);
  const extra = sheets.length - preview.length;

  return (
    <div class={styles.drawingBox} data-drawing-category={id}>
      <div class={css.heading}>
        <div class={styles.drawingBoxTitleRow}>
          <span class={isUploaded ? styles.checkIconGreen : styles.pendingIconGray}>
            <Icon name={isUploaded ? 'circle-check' : 'circle-dashed'} />
          </span>
          <h3 class={styles.drawingBoxTitle}>{title}</h3>
        </div>
        <span
          data-drawing-status=""
          class={`${isUploaded ? styles.sheetCountBadge : styles.sheetCountPending} ${css.status}`}
        >
          {drawingGroupStatus(sheets, lang)}
        </span>
      </div>
      <div class={styles.drawingBoxBody}>
        <div class={styles.blueprintThumbnailWrap}>{children}</div>
        <div class={styles.drawingListWrap}>
          {hasSheets ? (
            <>
              <ul class={styles.sheetList}>
                {preview.map((s) => (
                  <li key={s.id} class={styles.sheetListItem}>
                    <span class={styles.sheetNum}>{s.sheetNumber}</span>
                    <span class={styles.sheetName}>{s.name}</span>
                  </li>
                ))}
                {extra > 0 && (
                  <li class={styles.sheetExtra}>
                    + {extra} {engineerText(es.moreSheets, lang)}
                  </li>
                )}
              </ul>
              <button type="button" class={styles.viewSheetsBtn} onClick={onView}>
                <Icon name="eye" />
                <span>
                  {engineerText(es.viewSheetsBtn, lang)} ({sheets.length})
                </span>
              </button>
            </>
          ) : (
            <div class={styles.noSheetsMsg}>
              <span>{engineerText(es.noSheets, lang)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DrawingPackageCard({
  sheets,
  lang = 'en',
  onOpenUpload,
  onViewCategory,
  onOpenDrawings,
}: DrawingPackageCardProps) {
  const byCategory = (cat: DrawingCategory) => sheets.filter((s) => s.category === cat);
  const unsorted = byCategory('unsorted').length;

  return (
    <section class={styles.drawingCard} aria-labelledby="drawing-heading">
      <div class={styles.cardHeader}>
        <div class={styles.cardHeaderTitle}>
          <span class={styles.cardIconBlue}>
            <Icon name="file-text" />
          </span>
          <h2 id="drawing-heading" class={styles.cardTitle}>
            {engineerText(es.drawingPackageTitle, lang)}
          </h2>
        </div>
        <Button variant="secondary" icon="file-plus" onClick={onOpenUpload}>
          {engineerText(es.uploadDrawingsBtn, lang)}
        </Button>
      </div>

      {unsorted > 0 && (
        <InlineAlert tone="info" role="status">
          <p data-unsorted-sheets="">{pt.unsortedFmt(unsorted, lang)}</p>
          {onOpenDrawings && (
            <Button size="sm" onClick={onOpenDrawings}>
              {pt.openDrawings[lang]}
            </Button>
          )}
        </InlineAlert>
      )}
      <div class={styles.drawingGrid}>
        <DrawingGroupBox
          id="architectural"
          title={engineerText(es.archPlanLabel, lang)}
          sheets={byCategory('architectural')}
          lang={lang}
          onView={() => onViewCategory('architectural')}
        >
          <ArchBlueprint />
        </DrawingGroupBox>
        <DrawingGroupBox
          id="structural"
          title={engineerText(es.structPlanLabel, lang)}
          sheets={byCategory('structural')}
          lang={lang}
          onView={() => onViewCategory('structural')}
        >
          <StructBlueprint />
        </DrawingGroupBox>
        <DrawingGroupBox
          id="section-elevation"
          title={engineerText(es.secElevLabel, lang)}
          sheets={byCategory('section-elevation')}
          lang={lang}
          onView={() => onViewCategory('section-elevation')}
        >
          <SectionBlueprint />
        </DrawingGroupBox>
        <DrawingGroupBox
          id="member-details"
          title={engineerText(es.memberDetailsLabel, lang)}
          sheets={byCategory('member-details')}
          lang={lang}
          onView={() => onViewCategory('member-details')}
        >
          <DetailsBlueprint />
        </DrawingGroupBox>
      </div>
    </section>
  );
}
