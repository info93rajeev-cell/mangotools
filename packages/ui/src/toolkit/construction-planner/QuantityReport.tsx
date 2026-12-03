import { BbsSchedule } from './BbsSchedule.tsx';
import type { SavedOutput } from './bbsReport.ts';
import { QuantityValue } from './QuantityValue.tsx';
import styles from './quantityReport.module.css';
import { reportStrings as t } from './reportStrings.ts';

export function QuantityReport({
  output,
  includeSchedule = true,
}: {
  output: SavedOutput;
  includeSchedule?: boolean;
}) {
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
          s.memberType.charAt(0).toUpperCase() + s.memberType.slice(1),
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
      {includeSchedule && <BbsSchedule output={output} />}
    </div>
  );
}
function Summary({ title, headers, rows }: { title: string; headers: string[]; rows: string[][] }) {
  return (
    <section class={styles.scroll}>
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
