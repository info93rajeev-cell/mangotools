import {
  BUILD_PART_STEPS,
  type BuildPart,
  type BuildRoom,
  type PartFault,
  type SiteRole,
} from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';
import css from './modelProgress.module.css';
import { modelStepLabel, modelText, modelStrings as ms } from './modelStrings.ts';
import { partFaultStrings as fs } from './partFaultStrings.ts';
import faultCss from './partFaults.module.css';
import { hasOpenFault } from './partFaults.ts';
import { partTitle } from './partLabels.ts';

interface ModelListFallbackProps {
  parts: BuildPart[];
  rooms: BuildRoom[];
  faults?: readonly PartFault[];
  selectedId: string;
  lang: SiteLanguage;
  role: SiteRole;
  notice?: string;
  /** Names the floor too, when parts of several floors are listed. */
  floorsFrom?: readonly BuildPart[] | undefined;
  onSelectPart: (id: string) => void;
}

export function ModelListFallback({
  parts,
  rooms,
  faults,
  selectedId,
  lang,
  role,
  notice,
  floorsFrom,
  onSelectPart,
}: ModelListFallbackProps) {
  return (
    <section class={css.panel} aria-label={modelText(ms.listHeading, lang)}>
      {notice && <p class={css.soft}>{notice}</p>}
      {parts.length === 0 ? (
        <p class={css.soft}>{modelText(ms.noMatchingParts, lang)}</p>
      ) : (
        <ul class={css.fallbackList}>
          {parts.map((part) => {
            const steps = BUILD_PART_STEPS[part.kind];
            const done = part.log.length;
            const status = !part.confirmed
              ? modelText(ms.unconfirmedBadge, lang)
              : done >= steps.length
                ? modelText(ms.legendDone, lang)
                : modelText(ms.nextPrefix, lang) +
                  modelStepLabel(steps[done] ?? '', role, lang, part.kind);
            return (
              <li key={part.id}>
                <button
                  type="button"
                  class={`${css.listItemBtn} ${!part.confirmed ? css.listItemUnconfirmed : ''}`}
                  aria-pressed={part.id === selectedId}
                  onClick={() => onSelectPart(part.id)}
                >
                  <span>
                    <strong>{partTitle(part, rooms, lang, floorsFrom)}</strong>{' '}
                    {hasOpenFault(faults, part.id) && (
                      <span class={faultCss.badge}>⚠ {fs.badgeLabel[lang]}</span>
                    )}
                  </span>
                  <span class={css.soft}>
                    {done}/{steps.length} · {status}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
