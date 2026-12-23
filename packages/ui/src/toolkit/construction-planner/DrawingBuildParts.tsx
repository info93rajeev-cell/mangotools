import {
  BUILD_PART_STEPS,
  type BuildModel,
  type BuildPart,
  type ConstructionProject,
} from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { partTagText, partTagStrings as ps } from './drawingPartTagsStrings.ts';
import css from './drawingProposals.module.css';
import { ModelPartPanel } from './model/ModelPartPanel.tsx';
import {
  recordPartStep,
  togglePartPlanned,
  tomorrowIsoDate,
  undoLastPartStep,
} from './model/modelActions.ts';
import { usePartGuards } from './model/modelGuards.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import { floorLabel } from './site/stageStrings.ts';

export type PartState = 'done' | 'running' | 'pending';

export function partState(part: BuildPart): PartState {
  if (part.log.length === 0) return 'pending';
  return part.log.length < BUILD_PART_STEPS[part.kind].length ? 'running' : 'done';
}

const STATE_TEXT = {
  done: ps.statusDone,
  running: ps.statusRunning,
  pending: ps.statusPending,
} as const;

/** Accepted parts of one sheet. A sheet used for several floors shows one floor at a time. */
export function useDrawingBuildParts(
  project: ConstructionProject | null,
  drawingId: string | undefined,
  page: number,
) {
  const [selectedId, setSelectedId] = useState('');
  const [chosenLevel, setLevel] = useState<number | null>(null);
  const all = (project?.buildModel?.parts ?? []).filter(
    (part) => part.source?.drawingId === drawingId && part.source?.page === page,
  );
  const levels = [...new Set(all.map((part) => part.level))].sort((a, b) => a - b);
  const level = chosenLevel !== null && levels.includes(chosenLevel) ? chosenLevel : levels[0];
  const parts = all.filter((part) => part.level === level);
  const selected = parts.find((part) => part.id === selectedId) ?? null;
  return { all, parts, levels, level, setLevel, selected, select: setSelectedId };
}

export type DrawingBuildParts = ReturnType<typeof useDrawingBuildParts>;

export function BuildPartsOverlay({ view, lang }: { view: DrawingBuildParts; lang: SiteLanguage }) {
  return (
    <>
      {view.parts.map((part) => {
        const box = part.source;
        if (!box) return null;
        const state = partState(part);
        return (
          <button
            key={part.id}
            type="button"
            class={css.partBox}
            data-state={state}
            aria-pressed={view.selected?.id === part.id}
            aria-label={`${part.mark}: ${partTagText(STATE_TEXT[state], lang)}`}
            style={{
              left: `${box.x * 100}%`,
              top: `${box.y * 100}%`,
              width: `${box.width * 100}%`,
              height: `${box.height * 100}%`,
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              view.select(part.id);
            }}
          />
        );
      })}
    </>
  );
}

export function BuildPartsPanel({
  view,
  project,
  lang,
  onUpdateProject,
}: {
  view: DrawingBuildParts;
  project: ConstructionProject | null;
  lang: SiteLanguage;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const guards = usePartGuards(project);
  const model = project?.buildModel;
  if (!model || !view.parts.length || !onUpdateProject) return null;
  const update = async (change: (current: BuildModel) => BuildModel) => {
    setBusy(true);
    try {
      await onUpdateProject((p) => (p.buildModel ? { ...p, buildModel: change(p.buildModel) } : p));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section class={css.partsPanel} aria-label={partTagText(ps.partsOnSheet, lang)}>
      <div class={css.row}>
        <strong>{partTagText(ps.partsOnSheet, lang)}:</strong>
        {(['done', 'running', 'pending'] as const).map((state) => (
          <span key={state} class={css.stateCount} data-state={state}>
            {partTagText(STATE_TEXT[state], lang)}{' '}
            {view.parts.filter((part) => partState(part) === state).length}
          </span>
        ))}
        {view.levels.length > 1 &&
          view.levels.map((level) => (
            <button
              key={level}
              type="button"
              class={css.actionBtn}
              aria-pressed={level === view.level}
              onClick={() => view.setLevel(level)}
            >
              {level < 0 ? partTagText(ps.foundation, lang) : floorLabel(level, lang)}
            </button>
          ))}
        {view.selected && (
          <button type="button" class={css.actionBtn} onClick={() => view.select('')}>
            {partTagText(ps.closePart, lang)}
          </button>
        )}
      </div>
      {view.selected ? (
        <ModelPartPanel
          wallsCarrySlab={model.wallsCarrySlab}
          part={view.selected}
          allParts={model.parts}
          rooms={model.rooms}
          faults={model.faults}
          lang={lang}
          role={project?.site?.role ?? 'engineer'}
          busy={busy}
          guards={guards}
          onRecordStep={(entry) => update((m) => recordPartStep(m, entry.partId, entry))}
          onUndo={(id, photoStepId) => update((m) => undoLastPartStep(m, id, photoStepId))}
          onToggleTomorrow={(id) => update((m) => togglePartPlanned(m, id, tomorrowIsoDate()))}
          onUpdateModel={update}
        />
      ) : (
        <p class={css.statusText}>{partTagText(ps.tapPartHint, lang)}</p>
      )}
    </section>
  );
}
