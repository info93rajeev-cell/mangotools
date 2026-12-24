import { BarShapeSvg, shapeLabel } from './BarShapeSvg.tsx';
import { displayedShape, rowNotes } from './barReview.ts';
import { BBS_COLUMNS, type BbsItem, type SavedOutput } from './bbsReport.ts';
import css from './printReport.module.css';
import { QuantityValue } from './QuantityValue.tsx';
import { formatBbsValue } from './quantityFormat.ts';
import { cuttingMethodName, shapeDimensionLabel } from './reportLabels.ts';
import { memberStr, reportStr } from './site/engineerStudioStrings.ts';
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
  lang = 'en',
}: {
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
        <PrintBar key={`${item.memberId}-${item.barMark}`} item={item} lang={lang} />
      ))}
    </table>
  );
}
function cellText(key: string, value: string, lang: SiteLanguage): string {
  if (key === 'memberType') return memberStr(value as BbsItem['memberType'], lang);
  return formatBbsValue(key, value);
}

function PrintBar({ item, lang }: { item: BbsItem; lang: SiteLanguage }) {
  return (
    <tbody data-bbs-group="">
      <tr>
        {MAIN_COLUMNS.map(([key]) => (
          <td key={key} data-value={item[key]} title={item[key]}>
            {cellText(key, item[key], lang)}
          </td>
        ))}
      </tr>
      <tr>
        <td colSpan={MAIN_COLUMNS.length}>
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
            {key === 'cuttingMethodLabel'
              ? cuttingMethodName(item[key])
              : cellText(key, item[key], lang)}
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
