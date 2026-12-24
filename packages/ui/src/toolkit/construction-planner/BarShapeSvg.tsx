import type { SavedBar } from '@mangotools/runtime';
import { legs, type Shape } from './barReview.ts';
import { ev3Ui } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
export function shapeLabel(shape: Shape, lang: SiteLanguage): string {
  return ev3Ui.shapeNames[shape][lang];
}
const paths: Record<Shape, string> = {
  straight: 'M18 32 H128',
  'l-shape': 'M18 12 V44 H125',
  'u-shape': 'M18 12 V44 H125 V12',
  'closed-tie': 'M44 12 H107 V44 H44 Z M44 12 L58 26',
  'bent-up': 'M18 44 H38 L55 15 H95 L109 44 H126',
};
function pathFor(shape: Shape, end: SavedBar['endCondition']) {
  if (end === 'u-both') return 'M45 14 H24 A15 15 0 0 0 24 44 H122 A15 15 0 0 0 122 14 H101';
  if (end === 'u') return 'M45 14 H24 A15 15 0 0 0 24 44 H125';
  return paths[shape];
}
export function BarShapeSvg({
  shapeType: shape,
  endCondition,
  dimensionsMm = {},
  lang = 'en',
  compact = false,
  bare = false,
}: {
  shapeType: Shape;
  endCondition?: SavedBar['endCondition'];
  dimensionsMm?: SavedBar['shapeDetails']['dimensionsMm'];
  lang?: SiteLanguage;
  compact?: boolean;
  /** A small picture only, where the sizes are written beside it. */
  bare?: boolean;
}) {
  const dims = legs(shape, dimensionsMm, endCondition);
  const label = shapeLabel(shape, lang);
  const singleReturn = endCondition === 'u';
  const u = shape === 'u-shape' && !singleReturn;
  const tie = shape === 'closed-tie';
  const values = Object.entries(dims)
    .map(([k, n]) => k + ' = ' + (n ?? (lang === 'hi' ? 'इंजीनियर से पूछें' : 'ask engineer')))
    .join(' · ');
  if (bare)
    return (
      <svg viewBox="0 0 146 62" width="72" aria-hidden="true">
        <path
          d={pathFor(shape, endCondition)}
          fill="none"
          stroke="var(--color-primary)"
          stroke-width="4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    );
  return (
    <div style={{ maxWidth: '100%', overflowWrap: 'anywhere' }}>
      <svg
        role="img"
        aria-label={label + ' · ' + values + ' mm'}
        viewBox="0 0 146 62"
        width={compact ? '110' : '145'}
        style={{ display: 'block', maxWidth: '100%' }}
      >
        <path
          d={pathFor(shape, endCondition)}
          fill="none"
          stroke="#1665f5"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <g font-size="14" fill="currentColor" text-anchor="middle">
          <text x="73" y="59">
            {u || tie ? 'b' : 'a'}
          </text>
          {shape !== 'straight' && (
            <text x={tie ? 31 : singleReturn || endCondition === 'u-both' ? 25 : 7} y="31">
              {shape === 'l-shape' || singleReturn ? 'b' : 'a'}
            </text>
          )}
          {u && (
            <text x={endCondition === 'u-both' ? 121 : 137} y="31">
              c
            </text>
          )}
          {tie && (
            <text x="66" y="34">
              c
            </text>
          )}
        </g>
      </svg>
      <span>{values} mm</span>
    </div>
  );
}
