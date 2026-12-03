import type { SavedOutput } from './bbsReport.ts';
import { BBS_COLUMNS } from './bbsReport.ts';
import { QuantityValue } from './QuantityValue.tsx';
import { formatBbsValue } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { reportStrings as t } from './reportStrings.ts';

export function QuantityReport({ output }: { output: SavedOutput }) {
  return (
    <div class={styles.report}>
      <h3>{t.totals}</h3>
      <dl>
        <dt>{t.volume}</dt>
        <dd>
          <QuantityValue value={output.totalConcreteVolumeM3} />
        </dd>
        <dt>{t.weight}</dt>
        <dd>
          <QuantityValue value={output.totalRebarWeightKg} />
        </dd>
        <dt>{t.tonnes}</dt>
        <dd>
          <QuantityValue value={output.totalRebarWeightTonnes} />
        </dd>
      </dl>
      <Summary
        title={t.byDiameter}
        headers={[t.diameter, t.length, t.weight, t.tonnes]}
        rows={output.summaryByDiameter.map((s) => [
          s.diameterMm,
          s.totalLengthM,
          s.totalWeightKg,
          s.totalWeightTonnes,
        ])}
      />
      <Summary
        title={t.byType}
        headers={[t.type, t.volume, t.weight, t.tonnes]}
        rows={output.summaryByMemberType.map((s) => [
          s.memberType,
          s.concreteVolumeM3,
          s.totalRebarWeightKg,
          s.totalRebarWeightTonnes,
        ])}
      />
      <Summary
        title={t.concrete}
        headers={[t.grade, t.volume]}
        rows={output.summaryByConcreteGrade.map((s) => [s.concreteGrade, s.volumeM3])}
      />
      <BbsTable output={output} />
    </div>
  );
}
function Summary({ title, headers, rows }: { title: string; headers: string[]; rows: string[][] }) {
  return (
    <section>
      <h3>{title}</h3>
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, i) => (
                <td key={`${headers[i]}-${i}`}>
                  <QuantityValue value={cell} decimals={i === 0 ? 0 : 3} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
function BbsTable({ output }: { output: SavedOutput }) {
  return (
    <section
      aria-label={t.bbs}
      class={styles.scroll}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need access to the horizontal schedule.
      tabIndex={0}
    >
      <table>
        <caption>{t.bbs}</caption>
        <thead>
          <tr>
            {BBS_COLUMNS.map(([key, label]) => (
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
            <tr key={`${item.memberId}-${item.barMark}`}>
              {BBS_COLUMNS.map(([key]) => (
                <td key={key} data-value={item[key]} title={item[key]}>
                  {formatBbsValue(key, item[key])}
                </td>
              ))}
              <td>{item.shapeDetails.shapeType}</td>
              <td>
                {Object.entries(item.shapeDetails.dimensionsMm).map(([key, value]) => (
                  <div key={key}>
                    {key}: <QuantityValue value={value} decimals={0} />
                  </div>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
