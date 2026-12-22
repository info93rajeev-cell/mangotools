import type { BuildPartKind } from '@mangotools/runtime';
import type { ProposedPart } from './drawingPartTags.ts';
import {
  PART_KIND_SHORT_LABELS,
  partTagText,
  partTagStrings as ps,
} from './drawingPartTagsStrings.ts';
import css from './drawingProposals.module.css';
import type { SiteLanguage } from './site/siteStrings.ts';
import { floorLabel } from './site/stageStrings.ts';

export function DrawingProposalsOverlay({
  proposals,
  lang,
  onAcceptOne,
}: {
  proposals: ProposedPart[];
  lang: SiteLanguage;
  onAcceptOne: (prop: ProposedPart) => void;
}) {
  if (!proposals.length) return null;
  return (
    <>
      {proposals.map((prop) => (
        <button
          key={prop.id}
          type="button"
          class={css.proposalBox}
          style={{
            left: `${prop.source.x * 100}%`,
            top: `${prop.source.y * 100}%`,
            width: `${prop.source.width * 100}%`,
            height: `${prop.source.height * 100}%`,
          }}
          aria-label={`${prop.mark} — ${partTagText(ps.acceptOneBtn, lang)}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onAcceptOne(prop);
          }}
        />
      ))}
    </>
  );
}

export function DrawingProposalsBar({
  proposals,
  statusMsg,
  lang,
  storeys,
  level,
  onLevel,
  onAcceptOne,
  onAcceptKind,
  onRemoveOne,
  onClearAll,
}: {
  proposals: ProposedPart[];
  statusMsg: string;
  lang: SiteLanguage;
  storeys: number;
  level: number[];
  onLevel: (level: number[]) => void;
  onAcceptOne: (prop: ProposedPart) => void;
  onAcceptKind: (kind: BuildPartKind) => void;
  onRemoveOne: (id: string) => void;
  onClearAll: () => void;
}) {
  if (!proposals.length && !statusMsg) return null;
  const kinds = [...new Set(proposals.map((p) => p.kind))];
  return (
    <div class={css.proposalBar} role="status">
      {statusMsg && <p class={css.statusText}>{statusMsg}</p>}
      {proposals.length > 0 && (
        <>
          <label class={css.row}>
            <strong>{partTagText(ps.floorLabel, lang)}</strong>
            <select
              class={css.actionBtn}
              value={level[0] ?? ''}
              onChange={(e) =>
                onLevel(e.currentTarget.value ? [Number(e.currentTarget.value)] : [])
              }
            >
              <option value="">{partTagText(ps.floorPlaceholder, lang)}</option>
              {Array.from({ length: storeys }, (_, floor) => (
                <option key={floor} value={floor}>
                  {floorLabel(floor, lang)}
                </option>
              ))}
            </select>
          </label>
          {level.length > 0 && storeys > 1 && (
            <fieldset class={css.row}>
              <legend>{partTagText(ps.extraFloors, lang)}</legend>
              {Array.from({ length: storeys }, (_, floor) =>
                floor === level[0] ? null : (
                  <label key={floor}>
                    <input
                      type="checkbox"
                      checked={level.includes(floor)}
                      onChange={(e) =>
                        onLevel(
                          e.currentTarget.checked
                            ? [...level, floor]
                            : level.filter((x) => x !== floor),
                        )
                      }
                    />
                    {floorLabel(floor, lang)}
                  </label>
                ),
              )}
            </fieldset>
          )}
          <div class={css.row}>
            <strong>
              {partTagText(ps.proposalsBarTitle, lang)} {proposals.length}
            </strong>
            {kinds.map((kind) => {
              const label = PART_KIND_SHORT_LABELS[kind];
              const count = proposals.filter((p) => p.kind === kind).length;
              return (
                <button
                  key={kind}
                  type="button"
                  class={`${css.actionBtn} ${css.acceptBtn}`}
                  onClick={() => onAcceptKind(kind)}
                >
                  {partTagText(ps.acceptAllPrefix, lang)}
                  {label ? partTagText(label, lang) : kind} ({count}
                  {kind !== 'footing' && level.length > 1 && ` × ${level.length}`})
                </button>
              );
            })}
            <button type="button" class={css.actionBtn} onClick={onClearAll}>
              {partTagText(ps.clearAllBtn, lang)}
            </button>
          </div>
          <div class={css.chipList}>
            {proposals.map((prop) => (
              <span key={prop.id} class={css.chip}>
                <strong>{prop.mark}</strong>
                <button
                  type="button"
                  class={css.chipBtn}
                  aria-label={`${partTagText(ps.acceptOneBtn, lang)} ${prop.mark}`}
                  onClick={() => onAcceptOne(prop)}
                >
                  ✓
                </button>
                <button
                  type="button"
                  class={css.chipBtn}
                  aria-label={`${partTagText(ps.removeOneBtn, lang)} ${prop.mark}`}
                  onClick={() => onRemoveOne(prop.id)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
