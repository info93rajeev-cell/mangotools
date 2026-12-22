import type { SiteStage } from '@mangotools/runtime';
import { useEffect, useRef, useState } from 'preact/hooks';
import { siteStageStrings as st } from './siteStageStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import {
  unfinishedPredecessors,
  validateFinishStage,
  validateStageTiming,
  waitsNotOver,
} from './stageActions.ts';
import { defaultWaitDays, type SiteStageRecord } from './stageDependencies.ts';
import { stageTemplateById } from './stageStrings.ts';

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

function createStageCallbacks(
  stage: SiteStageRecord,
  todayIso: string,
  lang: SiteLanguage,
  draft: ReturnType<typeof useStageDraftInputs>,
  setPendingStartNames: (names: string[]) => void,
  setActionError: (msg: string) => void,
  setTimingError: (msg: string) => void,
  setTimingSaved: (saved: boolean) => void,
  allStages: SiteStage[],
  storeys: number,
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void,
) {
  const commitStart = () => {
    const eng = draft.engineerInput.trim();
    setPendingStartNames([]);
    setActionError('');
    onPatchStage((prev) => ({
      ...prev,
      status: 'in-progress',
      actualStart: prev.actualStart ?? todayIso,
      ...(eng ? { holdPointConfirmedBy: eng } : {}),
    }));
  };
  const handleStartClick = () => {
    setActionError('');
    const waiting = [
      ...unfinishedPredecessors(stage, allStages, storeys, lang),
      ...waitsNotOver(stage, allStages, storeys, todayIso, lang),
    ];
    // Removing slab props early can bring the slab down, so a warning alone is not enough.
    if (waiting.length > 0 && stage.templateId === 'prop-removal' && !draft.engineerInput.trim()) {
      return setActionError(`${st.propEarlyStartError[lang]}: ${waiting.join(', ')}`);
    }
    if (waiting.length > 0) setPendingStartNames(waiting);
    else commitStart();
  };
  const handleFinishClick = () => {
    const eng = draft.engineerInput.trim();
    const err = validateFinishStage(
      { ...stage, ...(eng ? { holdPointConfirmedBy: eng } : {}) },
      lang,
    );
    if (err) return setActionError(err);
    setActionError('');
    onPatchStage((prev) => ({
      ...prev,
      status: 'done',
      progressPercent: 100,
      actualStart: prev.actualStart ?? todayIso,
      actualFinish: prev.actualFinish ?? todayIso,
      ...(eng ? { holdPointConfirmedBy: eng } : {}),
    }));
  };
  const handleSaveTiming = () => {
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
      else delete next.holdPointConfirmedBy;
      return next;
    });
    setTimingSaved(true);
  };
  return { commitStart, handleStartClick, handleFinishClick, handleSaveTiming };
}

export function useStageDetailController(
  stage: SiteStageRecord,
  allStages: SiteStage[],
  storeys: number,
  todayIso: string,
  lang: SiteLanguage,
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void,
) {
  const template = stageTemplateById(stage.templateId);
  const draft = useStageDraftInputs(stage, template?.days ?? 5, defaultWaitDays(stage.templateId));
  const [pendingStartNames, setPendingStartNames] = useState<string[]>([]);
  const [actionError, setActionError] = useState('');
  const [timingError, setTimingError] = useState('');
  const [timingSaved, setTimingSaved] = useState(false);

  useEffect(() => {
    setPendingStartNames([]);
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
    setActionError,
    setTimingError,
    setTimingSaved,
    allStages,
    storeys,
    onPatchStage,
  );

  return {
    template,
    ...draft,
    pendingStartNames,
    setPendingStartNames,
    actionError,
    setActionError,
    timingError,
    timingSaved,
    setTimingSaved,
    ...actions,
  };
}
