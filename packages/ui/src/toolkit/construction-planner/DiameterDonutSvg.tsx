import type { SavedOutput } from './bbsReport.ts';
import css from './engineerMemberBbs.module.css';
import { formatQuantity } from './quantityFormat.ts';
import { ev3Ui, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export const DONUT_COLORS = ['#1665f5', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#06b6d4'];

export function DiameterDonutSvg({
  rows,
  totalWeightKg,
  lang,
}: {
  rows: SavedOutput['summaryByDiameter'];
  totalWeightKg: string;
  lang: SiteLanguage;
}) {
  const weights = rows.map((r) => Math.max(0, Number(r.totalWeightKg) || 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const r = 46;
  const circ = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div class={css.donutWrap}>
      <svg
        role="img"
        aria-label={studioText(ev3Ui.diameterDonutHeading, lang)}
        viewBox="0 0 120 120"
        width="120"
        height="120"
        style={{ flex: 'none' }}
      >
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-border)" stroke-width="16" />
        {total > 0 &&
          rows.map((row, idx) => {
            const share = weights[idx] / total;
            const dash = share * circ;
            const offset = -acc * circ;
            acc += share;
            return (
              <circle
                key={row.diameterMm}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                stroke-width="16"
                stroke-dasharray={`${dash} ${circ - dash}`}
                stroke-dashoffset={offset}
                transform="rotate(-90 60 60)"
              />
            );
          })}
        <text
          x="60"
          y="57"
          text-anchor="middle"
          font-size="12"
          font-weight="700"
          fill="currentColor"
        >
          {formatQuantity(totalWeightKg, 1)} kg
        </text>
        <text x="60" y="71" text-anchor="middle" font-size="12" fill="var(--color-text-muted)">
          {rows.length} {lang === 'hi' ? 'व्यास' : 'sizes'}
        </text>
      </svg>
    </div>
  );
}
