import type { BuildPart } from '@mangotools/runtime';
import type { Placement } from './drawingPlacement.ts';
import css from './placement.module.css';
import { placementText } from './placementStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export function PlacementReview({
  result,
  parts,
  lang,
}: {
  result: Placement;
  parts: BuildPart[];
  lang: SiteLanguage;
}) {
  const t = (key: string) => placementText(key, lang);
  const labels = new Map(
    parts.map((p, i) => [
      p.id,
      `${p.level < 0 ? t('foundation') : `${t('level')} ${p.level}`} · ${p.mark} #${i + 1}`,
    ]),
  );
  return (
    <div class={css.review} aria-live="polite">
      <strong>
        {t('placed')} · {result.placed.length} / {parts.length}
      </strong>
      {result.clashes.length > 0 && (
        <section>
          <strong>
            {t('clash')} ({result.clashes.length})
          </strong>
          <ul>
            {result.clashes.map((c) => (
              <li key={c.id}>
                {labels.get(c.id)} · {c.writtenMm} ≠ {c.clearMm} mm
              </li>
            ))}
          </ul>
        </section>
      )}
      {result.unplaced.length > 0 && (
        <section>
          <strong>
            {t('skipped')} ({result.unplaced.length})
          </strong>
          <ul>
            {result.unplaced.map((p) => (
              <li key={p.id}>
                {labels.get(p.id)} · {t(p.reason === 'level' ? 'heights' : p.reason)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {result.placed.length > 0 && (
        <details>
          <summary>{t('placed')} · x, y, z · dx, dy, dz (mm)</summary>
          <ul>
            {result.placed.map(({ id, box: b }) => (
              <li key={id}>
                {labels.get(id)} · {b.x}, {b.y}, {b.z} · {b.dx} × {b.dy} × {b.dz}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
