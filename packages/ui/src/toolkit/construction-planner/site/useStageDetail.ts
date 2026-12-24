import type { BuildModel, SiteStage, StageOverride } from '@mangotools/runtime';
import { useEffect, useRef, useState } from 'preact/hooks';
import { finishStop } from './finishStop.ts';
import type { SiteLanguage } from './siteStrings.ts';
import {
  unfinishedPredecessors,
  validateFinishStage,
  validateStageTiming,
  waitsNotOver,
} from './stageActions.ts';
import { type SiteRole, stageTemplateFor } from './stageCatalogEngineer.ts';
import { defaultWaitDays, type SiteStageRecord, stageFullName } from './stageDependencies.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import { type StageStop, seenStages, stageStop, wallsBefore } from './stageStop.ts';

function useStageDraftInputs(stage: SiteStageRecord, defaultDays: number, defaultWait: number) {
  const [durationInput, setDurationInput] = useState(String(stage.durationDays ?? defaultDays));
  const [waitInput, setWaitInput] = useState(String(stage.waitDays ?? defaultWait));
  const [engineerInput, setEngineerInput] = useState(stage.holdPointConfirmedBy ?? '');
  const [noteInput, setNoteInput] = useState(stage.note ?? '');
  const lastStageId = useRef(stage.id);

  useEffect(() => {
    if (lastStageId.current === stage.id) return;
    lastStageId.current = stage.id;
    setDurationInput(String(stage.durationDays ?? defaultDays));
    setWaitInput(String(stage.waitDays ?? defaultWait));
    setEngineerInput(stage.holdPointConfirmedBy ?? '');
    setNoteInput(stage.note ?? '');
  }, [
    stage.id,
    stage.durationDays,
    stage.waitDays,
    stage.holdPointConfirmedBy,
    stage.note,
    defaultDays,
    defaultWait,
  ]);

  return {
    durationInput,
    setDurationInput,
    waitInput,
    setWaitInput,
    engineerInput,
    setEngineerInput,
    noteInput,
    setNoteInput,
  };
}

/** Takes the person to what is missing: the first unticked check, else the engineer's name. */
function focusMissing(stageId: string) {
  const card = document.querySelector(`[data-stage-id="${stageId}"]`);
  const check = card?.querySelector<HTMLInputElement>('[data-stage-checks] input:not(:checked)');
  const name = document.getElementById(`eng-${stageId}`) as HTMLInputElement | null;
  (check ?? (name?.value.trim() ? null : name))?.focus();
}

function createSaveTimingHandler(
  stage: SiteStageRecord,
  lang: SiteLanguage,
  draft: ReturnType<typeof useStageDraftInputs>,
  setTimingError: (msg: string) => void,
  setTimingSaved: (saved: boolean) => void,
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void,
) {
  return () => {
    setTimingError('');
    setTimingSaved(false);
    const check = validateStageTiming(
      stage,
      draft.durationInput,
      draft.waitInput,
      draft.engineerInput,
      lang,
    );
    if (check.error) return setTimingError(check.error);
    onPatchStage((prev) => {
      const next: SiteStageRecord = { ...prev };
      if (check.durationDays !== undefined) next.durationDays = check.durationDays;
      else delete next.durationDays;
      if (check.waitDays !== undefined) next.waitDays = check.waitDays;
      else delete next.waitDays;
      if (draft.engineerInput.trim()) next.holdPointConfirmedBy = draft.engineerInput.trim();
      else if (prev.status !== 'done') delete next.holdPointConfirmedBy;
      return next;
    });
    setTimingSaved(true);
  };
}

export type PendingStop = StageStop & { then: 'start' | 'finish' };

/** Parts are still open. Closing the stage anyway is signed like every other exception. */
function partsLeftStop(stage: SiteStageRecord, names: string[], lang: SiteLanguage): PendingStop {
  const stop = { text: fl.partsLeft[lang], names, needsCube: false, first: [] };
  const then = 'finish' as const;
  return { ...stop, skipped: [stage.id], then };
}

function movedStage(
  prev: SiteStageRecord,
  then: 'start' | 'finish',
  todayIso: string,
  engineer: string,
  override: StageOverride | undefined,
): SiteStageRecord {
  return {
    ...prev,
    ...(then === 'start'
      ? { status: 'in-progress' as const }
      : {
          status: 'done' as const,
          progressPercent: 100,
          actualFinish: prev.actualFinish ?? todayIso,
        }),
    actualStart: prev.actualStart ?? todayIso,
    ...(engineer ? { holdPointConfirmedBy: engineer } : {}),
    ...(override ? { overrides: [...(prev.overrides ?? []), override] } : {}),
  };
}

function createStageCallbacks(
  stage: SiteStageRecord,
  todayIso: string,
  lang: SiteLanguage,
  draft: ReturnType<typeof useStageDraftInputs>,
  setPendingStartNames: (names: string[]) => void,
  unfinishedNames: string[],
  setActionError: (msg: string) => void,
  setTimingError: (msg: string) => void,
  setTimingSaved: (saved: boolean) => void,
  setStop: (stop: PendingStop | null) => void,
  allStages: SiteStage[],
  storeys: number,
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void,
  role?: SiteRole,
  wallsFirst: string[] = [],
  model?: BuildModel,
) {
  const commit = (then: 'start' | 'finish', override?: StageOverride) => {
    setPendingStartNames([]);
    setStop(null);
    setActionError('');
    const name = draft.engineerInput.trim();
    onPatchStage((prev) => movedStage(prev, then, todayIso, name, override));
  };
  const commitStart = () => commit('start');
  const commitFinish = () => commit('finish');
  /** Shows the stop. True when the work cannot go on yet. */
  const stopped = (then: 'start' | 'finish') => {
    const site = { stages: allStages, storeys, todayIso, lang, role };
    const stop =
      stageStop(stage, site) ?? (then === 'finish' ? finishStop(stage, { ...site, model }) : null);
    setStop(stop ? { ...stop, then } : null);
    return stop !== null;
  };
  const commitOverride = (item: StageOverride, then: 'start' | 'finish') => commit(then, item);
  const handleStartClick = () => {
    setActionError('');
    const waiting = [
      ...wallsFirst,
      ...unfinishedPredecessors(stage, allStages, storeys, lang, role),
      ...waitsNotOver(stage, allStages, storeys, todayIso, lang, role),
    ];
    if (stopped('start')) return;
    if (waiting.length > 0) setPendingStartNames(waiting);
    else commitStart();
  };
  const handleFinishClick = () => {
    const eng = draft.engineerInput.trim();
    const err = validateFinishStage(
      { ...stage, ...(eng ? { holdPointConfirmedBy: eng } : {}) },
      lang,
    );
    if (err) {
      focusMissing(stage.id);
      return setActionError(err);
    }
    if (stopped('finish')) return;
    setActionError('');
    if (unfinishedNames.length > 0) return setStop(partsLeftStop(stage, unfinishedNames, lang));
    commitFinish();
  };
  const handleSaveTiming = createSaveTimingHandler(
    stage,
    lang,
    draft,
    setTimingError,
    setTimingSaved,
    onPatchStage,
  );
  return {
    commitStart,
    commitOverride,
    handleStartClick,
    handleFinishClick,
    handleSaveTiming,
  };
}

export function useStageDetailController(
  stage: SiteStageRecord,
  stagesNow: SiteStage[],
  storeys: number,
  todayIso: string,
  lang: SiteLanguage,
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void,
  unfinishedNames: string[] = [],
  role?: SiteRole,
  model?: BuildModel,
) {
  const wallsCarrySlab = model?.wallsCarrySlab ?? false;
  const walls = wallsBefore(stage, stagesNow, wallsCarrySlab);
  const allStages = seenStages(stage, stagesNow, wallsCarrySlab);
  const template = stageTemplateFor(stage.templateId, role);
  const draft = useStageDraftInputs(stage, template?.days ?? 5, defaultWaitDays(stage.templateId));
  const [pendingStartNames, setPendingStartNames] = useState<string[]>([]);
  const [stop, setStop] = useState<PendingStop | null>(null);
  const [actionError, setActionError] = useState('');
  const [timingError, setTimingError] = useState('');
  const [timingSaved, setTimingSaved] = useState(false);

  useEffect(() => {
    setPendingStartNames([]);
    setStop(null);
    setActionError('');
    setTimingError('');
    setTimingSaved(false);
  }, [stage.id]);

  const actions = createStageCallbacks(
    stage,
    todayIso,
    lang,
    draft,
    setPendingStartNames,
    unfinishedNames,
    setActionError,
    setTimingError,
    setTimingSaved,
    setStop,
    allStages,
    storeys,
    onPatchStage,
    role,
    walls.map((s) => stageFullName(s, lang, role)),
    model,
  );

  return {
    template,
    ...draft,
    pendingStartNames,
    setPendingStartNames,
    stop,
    setStop,
    actionError,
    setActionError,
    timingError,
    timingSaved,
    setTimingSaved,
    ...actions,
  };
}
