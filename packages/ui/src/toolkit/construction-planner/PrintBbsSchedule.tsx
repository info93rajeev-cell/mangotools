import { BarShapeSvg, shapeLabel } from './BarShapeSvg.tsx';
import { displayedShape, rowNotes } from './barReview.ts';
import { BBS_COLUMNS, type BbsItem, type SavedOutput } from './bbsReport.ts';
import css from './printReport.module.css';
import { QuantityValue } from './QuantityValue.tsx';
import { formatBbsValue } from './quantityFormat.ts';
import { cuttingMethodName, shapeDimensionLabel } from './reportLabels.ts';
import { reportStrings as t } from './reportStrings.ts';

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

export function PrintBbsSchedule({ output }: { output: SavedOutput }) {
  return (
    <table>
      <caption>{t.bbs}</caption>
      <thead>
        <tr>
          {MAIN_COLUMNS.map(([key, label]) => (
            <th key={key} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      {output.bbsItems.map((item) => (
        <PrintBar key={`${item.memberId}-${item.barMark}`} item={item} />
      ))}
    </table>
  );
}
function PrintBar({ item }: { item: BbsItem }) {
  return (
    <tbody data-bbs-group="">
      <tr>
        {MAIN_COLUMNS.map(([key]) => (
          <td key={key} data-value={item[key]} title={item[key]}>
            {formatBbsValue(key, item[key])}
          </td>
        ))}
      </tr>
      <tr>
        <td colSpan={MAIN_COLUMNS.length}>
          <PrintBarDetails item={item} />
        </td>
      </tr>
    </tbody>
  );
}

function PrintBarDetails({ item }: { item: BbsItem }) {
  return (
    <dl class={css.details}>
      {DETAILS.map(([key, label]) => (
        <div key={key}>
          <dt>{label}:</dt>
          <dd data-value={item[key]} title={item[key]}>
            {key === 'cuttingMethodLabel'
              ? cuttingMethodName(item[key])
              : formatBbsValue(key, item[key])}
          </dd>
        </div>
      ))}
      <div>
        <dt>{t.shape}:</dt>
        <dd>
          {shapeLabel(displayedShape(item.shapeDetails), 'en')}
          <BarShapeSvg
            endCondition={item.endCondition}
            shapeType={displayedShape(item.shapeDetails)}
            dimensionsMm={item.shapeDetails.dimensionsMm}
            compact
          />
          {rowNotes(item)}
        </dd>
      </div>
      {Object.entries(item.shapeDetails.dimensionsMm).map(([key, value]) => (
        <div key={key}>
          <dt>{shapeDimensionLabel(key)}:</dt>
          <dd>
            <QuantityValue value={value} decimals={0} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
