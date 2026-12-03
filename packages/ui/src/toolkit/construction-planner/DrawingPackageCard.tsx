import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import styles from './constructionPlanner.module.css';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import {
  ArchBlueprint,
  DetailsBlueprint,
  SectionBlueprint,
  StructBlueprint,
} from './DrawingBlueprints.tsx';
import { drawingGroupStatus } from './drawingGroupStatus.ts';
import css from './drawingPackage.module.css';
import type { DrawingCategory, SheetMetadata } from './types.ts';

interface DrawingPackageCardProps {
  sheets: SheetMetadata[];
  onOpenUpload: () => void;
  onViewCategory: (cat: DrawingCategory) => void;
}

interface GroupBoxProps {
  id: DrawingCategory;
  title: string;
  sheets: SheetMetadata[];
  onView: () => void;
  children: preact.JSX.Element;
}

function DrawingGroupBox({ id, title, sheets, onView, children }: GroupBoxProps) {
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
          {drawingGroupStatus(sheets)}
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
                    + {extra} {t.moreSheets}
                  </li>
                )}
              </ul>
              <button type="button" class={styles.viewSheetsBtn} onClick={onView}>
                <Icon name="eye" />
                <span>
                  {t.viewSheetsBtn} ({sheets.length})
                </span>
              </button>
            </>
          ) : (
            <div class={styles.noSheetsMsg}>
              <span>{t.noSheets}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DrawingPackageCard({
  sheets,
  onOpenUpload,
  onViewCategory,
}: DrawingPackageCardProps) {
  const byCategory = (cat: DrawingCategory) => sheets.filter((s) => s.category === cat);

  return (
    <section class={styles.drawingCard} aria-labelledby="drawing-heading">
      <div class={styles.cardHeader}>
        <div class={styles.cardHeaderTitle}>
          <span class={styles.cardIconBlue}>
            <Icon name="file-text" />
          </span>
          <h2 id="drawing-heading" class={styles.cardTitle}>
            {t.drawingPackageTitle}
          </h2>
        </div>
        <Button variant="secondary" icon="file-plus" onClick={onOpenUpload}>
          {t.uploadDrawingsBtn}
        </Button>
      </div>

      <div class={styles.drawingGrid}>
        <DrawingGroupBox
          id="architectural"
          title={t.archPlanLabel}
          sheets={byCategory('architectural')}
          onView={() => onViewCategory('architectural')}
        >
          <ArchBlueprint />
        </DrawingGroupBox>
        <DrawingGroupBox
          id="structural"
          title={t.structPlanLabel}
          sheets={byCategory('structural')}
          onView={() => onViewCategory('structural')}
        >
          <StructBlueprint />
        </DrawingGroupBox>
        <DrawingGroupBox
          id="section-elevation"
          title={t.secElevLabel}
          sheets={byCategory('section-elevation')}
          onView={() => onViewCategory('section-elevation')}
        >
          <SectionBlueprint />
        </DrawingGroupBox>
        <DrawingGroupBox
          id="member-details"
          title={t.memberDetailsLabel}
          sheets={byCategory('member-details')}
          onView={() => onViewCategory('member-details')}
        >
          <DetailsBlueprint />
        </DrawingGroupBox>
      </div>
    </section>
  );
}
