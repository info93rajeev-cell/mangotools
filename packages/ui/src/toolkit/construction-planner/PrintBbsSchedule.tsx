import type { ConstructionProject, ProjectRevision } from '@mangotools/runtime';
import { BarShapeSvg, shapeLabel } from './BarShapeSvg.tsx';
import { displayedShape, fieldValue, rowNotes } from './barReview.ts';
import { BBS_COLUMNS, type BbsItem, type SavedOutput } from './bbsReport.ts';
import { cutReview } from './cutReview.ts';
import { cutText } from './cutStrings.ts';
import css from './printReport.module.css';
import { QuantityValue } from './QuantityValue.tsx';
import { shapeDimensionLabel } from './reportLabels.ts';
import { reportStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

const MAIN_KEYS = [
  'barMark',
  'memberLabel',
  'memberType',
  'diameterMm',
  'singleBarCuttingLengthMm',
  'totalBarCount',
  'totalLengthM',
  'totalWeightKg',
  'totalWeightTonnes',
];
const MAIN_COLUMNS = BBS_COLUMNS.filter(([key]) => MAIN_KEYS.includes(key));
const DETAILS = BBS_COLUMNS.filter(([key]) => key !== 'memberId' && !MAIN_KEYS.includes(key));

type PrintKey = Parameters<typeof reportStr>[0];

export function PrintBbsSchedule({
  output,
  project,
  revision,
  lang = 'en',
}: {
  project: ConstructionProject;
  revision: ProjectRevision;
  output: SavedOutput;
  lang?: SiteLanguage;
}) {
  return (
    <table>
      <caption>{reportStr('bbs', lang)}</caption>
      <thead>
        <tr>
          {MAIN_COLUMNS.map(([key, , labelKey]) => (
            <th key={key} scope="col">
              {reportStr(labelKey as PrintKey, lang)}
            </th>
          ))}
        </tr>
      </thead>
      {output.bbsItems.map((item) => (
        <PrintBar
          review={cutReview(item, project, revision, lang)}
          key={`${item.memberId}-${item.barMark}`}
          item={item}
          lang={lang}
        />
      ))}
    </table>
  );
}
function PrintBar({
  item,
  lang,
  review,
}: {
  review: ReturnType<typeof cutReview>;
  item: BbsItem;
  lang: SiteLanguage;
}) {
  return (
    <tbody data-bbs-group="">
      <tr>
        {MAIN_COLUMNS.map(([key]) => (
          <td key={key} data-value={item[key]} title={item[key]}>
            {key === 'singleBarCuttingLengthMm' ? (
              <strong
                style={
                  review.state === 'no'
                    ? {
                        display: 'block',
                        border: '2px solid black',
                        color: 'black',
                        whiteSpace: 'normal',
                        fontWeight: 700,
                      }
                    : undefined
                }
              >
                {fieldValue(item, key, lang)}{' '}
                {review.state === 'no' ? cutText('stop', lang) : review.label}
              </strong>
            ) : (
              fieldValue(item, key, lang)
            )}
          </td>
        ))}
      </tr>
      <tr>
        <td colSpan={MAIN_COLUMNS.length}>
          <strong>
            {review.label}
            {review.detail && ' · '}
            {review.detail}
          </strong>
          <PrintBarDetails item={item} lang={lang} />
        </td>
      </tr>
    </tbody>
  );
}

function PrintBarDetails({ item, lang }: { item: BbsItem; lang: SiteLanguage }) {
  return (
    <dl class={css.details}>
      {DETAILS.map(([key, , labelKey]) => (
        <div key={key}>
          <dt>{reportStr(labelKey as PrintKey, lang)}:</dt>
          <dd data-value={item[key]} title={item[key]}>
            {fieldValue(item, key, lang)}
          </dd>
        </div>
      ))}
      <div>
        <dt>{reportStr('shape', lang)}:</dt>
        <dd>
          {shapeLabel(displayedShape(item.shapeDetails), lang)}
          <BarShapeSvg
            endCondition={item.endCondition}
            shapeType={displayedShape(item.shapeDetails)}
            dimensionsMm={item.shapeDetails.dimensionsMm}
            compact
            lang={lang}
          />
          {rowNotes(item, lang)}
        </dd>
      </div>
      {Object.entries(item.shapeDetails.dimensionsMm).map(([key, value]) => (
        <div key={key}>
          <dt>{shapeDimensionLabel(key, lang)}:</dt>
          <dd>
            <QuantityValue value={value} decimals={0} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
