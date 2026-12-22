import type { BbsItem } from './bbsReport.ts';
import { formatQuantity } from './quantityFormat.ts';
import { ev3Ui } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

type ShapeType = BbsItem['shapeDetails']['shapeType'];

function shapePath(shape: ShapeType): string {
  switch (shape) {
    case 'straight':
      return 'M 14 28 L 86 28';
    case 'bent-up':
      return 'M 12 38 L 32 38 L 44 16 L 68 16 L 78 38 L 88 38';
    case 'u-shape':
      return 'M 16 14 L 16 38 L 84 38 L 84 14';
    case 'l-shape':
      return 'M 16 12 L 16 40 L 84 40';
    case 'closed-tie':
      return 'M 26 12 L 74 12 L 74 42 L 26 42 Z M 30 18 L 38 12';
  }
}

export function shapeLabel(shape: ShapeType, lang: SiteLanguage): string {
  return ev3Ui.shapeNames[shape][lang];
}

export function BarShapeSvg({
  shapeType,
  dimensionsMm,
  lang = 'en',
  compact = false,
}: {
  shapeType: ShapeType;
  dimensionsMm?: Record<string, string>;
  lang?: SiteLanguage;
  compact?: boolean;
}) {
  const path = shapePath(shapeType);
  const label = shapeLabel(shapeType, lang);
  const primaryDim =
    dimensionsMm?.span ??
    dimensionsMm?.length ??
    dimensionsMm?.a_out ??
    dimensionsMm?.A_inside ??
    '';

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 100 52"
      width={compact ? '72' : '96'}
      height={compact ? '36' : '48'}
      style={{ display: 'block', color: 'var(--color-text)' }}
    >
      <path
        d={path}
        fill="none"
        stroke="#1665f5"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      {primaryDim && (
        <text x="50" y="50" text-anchor="middle" font-size="8.5" fill="currentColor">
          {formatQuantity(primaryDim, 0)}
        </text>
      )}
    </svg>
  );
}
