import { BBS_COLUMNS, type BbsItem, type SavedOutput } from './bbsReport.ts';
import { QuantityValue } from './QuantityValue.tsx';
import { formatBbsValue } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { shapeDimensionLabel } from './reportLabels.ts';
import { reportStrings as t } from './reportStrings.ts';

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

export function BbsSchedule({ output }: { output: SavedOutput }) {
  return (
    <>
      <DesktopSchedule output={output} />
      <BbsCards output={output} />
    </>
  );
}
function DesktopSchedule({ output }: { output: SavedOutput }) {
  return (
    <section
      aria-label={t.bbs}
      class={`${styles.scroll} ${styles.schedule}`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard access to horizontal schedule.
      tabIndex={0}
    >
      <table>
        <caption>{t.bbs}</caption>
        <thead>
          <tr>
            {SCREEN_BBS_COLUMNS.map(([key, label]) => (
              <th key={key} scope="col">
                {label}
              </th>
            ))}
            <th scope="col">{t.shape}</th>
            <th scope="col">{t.dimensions}</th>
          </tr>
        </thead>
        <tbody>
          {output.bbsItems.map((item) => (
            <BbsRow key={`${item.memberId}-${item.barMark}`} item={item} />
          ))}
        </tbody>
      </table>
    </section>
  );
}
function BbsCards({ output }: { output: SavedOutput }) {
  return (
    <section class={styles.cards} aria-label={t.bbs}>
      {output.bbsItems.map((item) => (
        <article key={`${item.memberId}-${item.barMark}`}>
          <h3>{item.barMark}</h3>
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
              <dd>{item.shapeDetails.shapeType}</dd>
            </div>
          </dl>
          <ShapeDimensions item={item} />
        </article>
      ))}
    </section>
  );
}
function BbsRow({ item }: { item: BbsItem }) {
  return (
    <tr>
      {SCREEN_BBS_COLUMNS.map(([key]) => (
        <td key={key} data-value={item[key]} title={item[key]}>
          {formatBbsValue(key, item[key])}
        </td>
      ))}
      <td>{item.shapeDetails.shapeType}</td>
      <td>
        <ShapeDimensions item={item} />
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
