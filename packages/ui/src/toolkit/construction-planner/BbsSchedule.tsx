import type { ConstructionProject } from '@mangotools/runtime';
import { BarShapeSvg, shapeLabel } from './BarShapeSvg.tsx';
import { dimLabel, displayedShape, fieldValue, header, rowNotes } from './barReview.ts';

import { BBS_COLUMNS, type BbsItem, type SavedOutput } from './bbsReport.ts';
import evCss from './engineerMemberBbs.module.css';
import { drawingLinksForMember } from './memberPreviewHelper.ts';
import styles from './quantityReport.module.css';
import { ev3Ui, reportStr, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export const SCREEN_BBS_COLUMNS = BBS_COLUMNS.filter(([key]) => key !== 'memberId');
const primary = [
  'barMark',
  'memberLabel',
  'diameterMm',
  'singleBarCuttingLengthMm',
  'totalBarCount',
  'totalLengthM',
  'totalWeightKg',
];
const main = SCREEN_BBS_COLUMNS.filter(([k]) => primary.includes(k));

interface Options {
  project?: ConstructionProject | null;
  lang?: SiteLanguage;
  onOpenDrawingMark?: (drawingId: string, memberId?: string) => void;
}
interface Row extends Options {
  item: BbsItem;
  mobile?: boolean;
}

export function BbsSchedule({ output, ...options }: Options & { output: SavedOutput }) {
  const lang = options.lang ?? 'en';
  const title = reportStr('bbs', lang);
  return (
    <>
      <section class={styles.schedule}>
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              {main.map(([k, label]) => (
                <th key={k} scope="col">
                  {header(label, lang)}
                </th>
              ))}
            </tr>
          </thead>
          {output.bbsItems.map((item) => (
            <tbody key={item.memberId + '-' + item.barMark}>
              <tr>
                {main.map(([key]) => (
                  <td key={key} data-value={item[key]} title={item[key]}>
                    {fieldValue(item, key, lang)}
                  </td>
                ))}
              </tr>
              <tr>
                <td colSpan={main.length}>
                  <Details item={item} {...options} />
                </td>
              </tr>
            </tbody>
          ))}
        </table>
      </section>
      <section class={styles.cards} aria-label={title}>
        {output.bbsItems.map((item) => (
          <article key={item.memberId + '-' + item.barMark}>
            <h3>{item.barMark}</h3>
            <Details mobile item={item} {...options} />
          </article>
        ))}
      </section>
    </>
  );
}

function Details({ item, project, lang = 'en', mobile, onOpenDrawingMark }: Row) {
  const shape = displayedShape(item.shapeDetails);
  const dims = item.shapeDetails.dimensionsMm;
  const columns = SCREEN_BBS_COLUMNS.filter(([key]) =>
    mobile ? key !== 'barMark' : !primary.includes(key),
  );
  const links = drawingLinksForMember(project ?? null, item.memberId);
  return (
    <div class={styles.barDetails}>
      <div>
        <BarShapeSvg
          endCondition={item.endCondition}
          shapeType={shape}
          dimensionsMm={dims}
          lang={lang}
        />
        <strong>{shapeLabel(shape, lang)}</strong>
        {Object.entries(dims).map(([key, value]) => (
          <div key={key}>
            {dimLabel(key, lang)}: {value}
          </div>
        ))}
      </div>
      <div>
        <dl>
          {columns.map(([key, label]) => (
            <div key={key}>
              <dt>{header(label, lang)}</dt>
              <dd data-value={item[key]} title={item[key]}>
                {fieldValue(item, key, lang)}
              </dd>
            </div>
          ))}
        </dl>
        <strong>{rowNotes(item, lang)}</strong>
        {links.length > 0 && (
          <div>
            {studioText(ev3Ui.openDrawingCol, lang)}{' '}
            {links.map((s) => (
              <button
                key={s.drawingId}
                type="button"
                class={evCss.chipBtn}
                onClick={() => onOpenDrawingMark?.(s.drawingId, item.memberId)}
              >
                {s.sheetNumber}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
