import type { ConstructionProject } from '@mangotools/runtime';
import { Icon } from '../../primitives/Icon.tsx';
import { BarShapeSvg, shapeLabel } from './BarShapeSvg.tsx';
import { BBS_COLUMNS, type BbsItem, type SavedOutput } from './bbsReport.ts';
import evCss from './engineerMemberBbs.module.css';
import { drawingLinksForMember } from './memberPreviewHelper.ts';
import { QuantityValue } from './QuantityValue.tsx';
import { formatBbsValue } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { shapeDimensionLabel } from './reportLabels.ts';
import { reportStrings as t } from './reportStrings.ts';
import { ev3Ui, reportStr, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export const SCREEN_BBS_COLUMNS = BBS_COLUMNS.filter(([key]) => key !== 'memberId');
const CARD_COLUMNS = SCREEN_BBS_COLUMNS.filter(([key]) =>
  [
    'memberLabel',
    'diameterMm',
    'singleBarCuttingLengthMm',
    'totalBarCount',
    'totalLengthM',
    'totalWeightKg',
  ].includes(key),
);

function MemberDrawingChips({
  project,
  memberId,
  onOpenDrawingMark,
}: {
  project: ConstructionProject | null;
  memberId: string;
  onOpenDrawingMark?: (drawingId: string, memberId?: string) => void;
}) {
  const links = drawingLinksForMember(project, memberId);
  if (!links.length) return <span>—</span>;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
      {links.map((chip) => (
        <button
          key={chip.drawingId}
          type="button"
          class={evCss.chipBtn}
          onClick={() => onOpenDrawingMark?.(chip.drawingId, memberId)}
        >
          <Icon name="file-text" />
          <span>{chip.sheetNumber}</span>
        </button>
      ))}
    </div>
  );
}

export function BbsSchedule({
  output,
  project = null,
  lang = 'en',
  onOpenDrawingMark,
}: {
  output: SavedOutput;
  project?: ConstructionProject | null;
  lang?: SiteLanguage;
  onOpenDrawingMark?: (drawingId: string, memberId?: string) => void;
}) {
  return (
    <>
      <DesktopSchedule
        output={output}
        project={project}
        lang={lang}
        onOpenDrawingMark={onOpenDrawingMark}
      />
      <BbsCards
        output={output}
        project={project}
        lang={lang}
        onOpenDrawingMark={onOpenDrawingMark}
      />
    </>
  );
}

function DesktopSchedule({
  output,
  project,
  lang,
  onOpenDrawingMark,
}: {
  output: SavedOutput;
  project: ConstructionProject | null;
  lang: SiteLanguage;
  onOpenDrawingMark?: (drawingId: string, memberId?: string) => void;
}) {
  return (
    <section
      aria-label={reportStr('bbs', lang)}
      class={`${styles.scroll} ${styles.schedule}`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard access to horizontal schedule.
      tabIndex={0}
    >
      <table>
        <caption>{reportStr('bbs', lang)}</caption>
        <thead>
          <tr>
            {SCREEN_BBS_COLUMNS.map(([key, label]) => (
              <th key={key} scope="col">
                {label}
              </th>
            ))}
            <th scope="col">{reportStr('shape', lang)}</th>
            <th scope="col">{reportStr('dimensions', lang)}</th>
            <th scope="col">{studioText(ev3Ui.openDrawingCol, lang)}</th>
          </tr>
        </thead>
        <tbody>
          {output.bbsItems.map((item) => (
            <BbsRow
              key={`${item.memberId}-${item.barMark}`}
              item={item}
              project={project}
              lang={lang}
              onOpenDrawingMark={onOpenDrawingMark}
            />
          ))}
        </tbody>
      </table>
    </section>
  );
}

function BbsCards({
  output,
  project,
  lang,
  onOpenDrawingMark,
}: {
  output: SavedOutput;
  project: ConstructionProject | null;
  lang: SiteLanguage;
  onOpenDrawingMark?: (drawingId: string, memberId?: string) => void;
}) {
  return (
    <section class={styles.cards} aria-label={reportStr('bbs', lang)}>
      {output.bbsItems.map((item) => (
        <article key={`${item.memberId}-${item.barMark}`}>
          <h3>{item.barMark}</h3>
          <BarShapeSvg
            shapeType={item.shapeDetails.shapeType}
            dimensionsMm={item.shapeDetails.dimensionsMm}
            lang={lang}
            compact
          />
          <dl>
            {CARD_COLUMNS.map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd data-value={item[key]} title={item[key]}>
                  {formatBbsValue(key, item[key])}
                </dd>
              </div>
            ))}
            <div>
              <dt>{t.shape}</dt>
              <dd>{shapeLabel(item.shapeDetails.shapeType, lang)}</dd>
            </div>
          </dl>
          <ShapeDimensions item={item} />
          <div style={{ marginTop: '8px' }}>
            <MemberDrawingChips
              project={project}
              memberId={item.memberId}
              onOpenDrawingMark={onOpenDrawingMark}
            />
          </div>
        </article>
      ))}
    </section>
  );
}

function BbsRow({
  item,
  project,
  lang,
  onOpenDrawingMark,
}: {
  item: BbsItem;
  project: ConstructionProject | null;
  lang: SiteLanguage;
  onOpenDrawingMark?: (drawingId: string, memberId?: string) => void;
}) {
  return (
    <tr>
      {SCREEN_BBS_COLUMNS.map(([key]) => (
        <td key={key} data-value={item[key]} title={item[key]}>
          {formatBbsValue(key, item[key])}
        </td>
      ))}
      <td>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <BarShapeSvg
            shapeType={item.shapeDetails.shapeType}
            dimensionsMm={item.shapeDetails.dimensionsMm}
            lang={lang}
            compact
          />
          <span>{item.shapeDetails.shapeType}</span>
        </div>
      </td>
      <td>
        <ShapeDimensions item={item} />
      </td>
      <td>
        <MemberDrawingChips
          project={project}
          memberId={item.memberId}
          onOpenDrawingMark={onOpenDrawingMark}
        />
      </td>
    </tr>
  );
}

function ShapeDimensions({ item }: { item: BbsItem }) {
  return (
    <div>
      {Object.entries(item.shapeDetails.dimensionsMm).map(([key, value]) => (
        <div key={key}>
          {shapeDimensionLabel(key)}: <QuantityValue value={value} decimals={0} />
        </div>
      ))}
    </div>
  );
}
