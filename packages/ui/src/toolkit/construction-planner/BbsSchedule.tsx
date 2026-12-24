import type { ConstructionProject } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Icon } from '../../primitives/Icon.tsx';
import { BarShapeSvg, shapeLabel } from './BarShapeSvg.tsx';
import {
  dimLabel,
  displayedShape,
  fieldValue,
  header,
  notForCutting,
  rowNotes,
} from './barReview.ts';

import { barText } from './barStrings.ts';
import { BBS_COLUMNS, type BbsItem, type SavedOutput } from './bbsReport.ts';
import evCss from './engineerMemberBbs.module.css';
import { drawingLinksForMember } from './memberPreviewHelper.ts';
import { screenNumber } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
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
/** Already in the closed line, or the same number in another unit. */
const REPEATED_ON_PHONE = ['barMark', 'memberType', 'singleBarCuttingLengthM', 'totalWeightTonnes'];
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
  const key = (item: BbsItem) => item.memberId + '-' + item.barMark;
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
            <TableBar key={key(item)} item={item} {...options} />
          ))}
        </table>
      </section>
      <section class={styles.cards} aria-label={title}>
        {output.bbsItems.map((item) => (
          <CardBar key={key(item)} item={item} {...options} />
        ))}
      </section>
    </>
  );
}

/** One line for each bar; its drawing and working open from the bar mark. */
function TableBar({ item, ...options }: Row) {
  const [open, setOpen] = useState(false);
  const lang = options.lang ?? 'en';
  return (
    <tbody>
      <tr>
        {main.map(([key]) => (
          <td key={key} data-value={item[key]} title={item[key]}>
            {key === 'barMark' ? (
              <button
                type="button"
                class={styles.rowToggle}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
              >
                <Icon name={open ? 'chevron-down' : 'chevron-right'} />
                {item.barMark}
              </button>
            ) : (
              screenValue(item, key, lang)
            )}
          </td>
        ))}
      </tr>
      <CutWarning item={item} lang={lang} />
      <tr hidden={!open}>
        <td colSpan={main.length}>
          <Details item={item} {...options} />
        </td>
      </tr>
    </tbody>
  );
}

function CutWarning({ item, lang }: { item: BbsItem; lang: SiteLanguage }) {
  if (!notForCutting(item)) return null;
  return (
    <tr>
      <td colSpan={main.length} class={styles.cutWarning}>
        {barText('notForCutting', lang)}
      </td>
    </tr>
  );
}

function CardBar({ item, ...options }: Row) {
  const lang = options.lang ?? 'en';
  const nos = engineerText(es.nosUnit, lang);
  return (
    <article>
      <details>
        <summary>
          <span class={styles.cardShape}>
            <BarShapeSvg
              bare
              endCondition={item.endCondition}
              shapeType={displayedShape(item.shapeDetails)}
            />
          </span>
          <h3>{item.barMark}</h3>
          <span class={styles.cardLine}>
            Ø{item.diameterMm} · {fieldValue(item, 'singleBarCuttingLengthMm', lang)} mm ·{' '}
            {item.totalBarCount} {nos} · {screenValue(item, 'totalWeightKg', lang)} kg
          </span>
        </summary>
        <Details mobile item={item} {...options} />
      </details>
      {notForCutting(item) && <p class={styles.cutWarning}>{barText('notForCutting', lang)}</p>}
    </article>
  );
}

/** Weights read to one decimal on screen; the file and the print keep three. */
function screenValue(item: BbsItem, key: keyof BbsItem, lang: SiteLanguage) {
  if (key === 'totalWeightKg') return screenNumber(String(item[key]));
  return fieldValue(item, key, lang);
}

function Details({ item, project, lang = 'en', mobile, onOpenDrawingMark }: Row) {
  const shape = displayedShape(item.shapeDetails);
  const dims = item.shapeDetails.dimensionsMm;
  const columns = SCREEN_BBS_COLUMNS.filter(([key]) =>
    mobile ? !REPEATED_ON_PHONE.includes(key) : !primary.includes(key),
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
