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
export function BarShapeSvg({
  shapeType: shape,
  dimensionsMm = {},
  lang = 'en',
  compact = false,
}: {
  shapeType: Shape;
  dimensionsMm?: SavedBar['shapeDetails']['dimensionsMm'];
  lang?: SiteLanguage;
  compact?: boolean;
}) {
  const dims = legs(shape, dimensionsMm);
  const label = shapeLabel(shape, lang);
  const u = shape === 'u-shape';
  const tie = shape === 'closed-tie';
  const values = Object.entries(dims)
    .map(([k, n]) => k + ' = ' + (n ?? '?'))
    .join(' · ');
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
          d={paths[shape]}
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
            <text x={tie ? 31 : 7} y="31">
              {shape === 'l-shape' ? 'b' : 'a'}
            </text>
          )}
          {u && (
            <text x="137" y="31">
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
