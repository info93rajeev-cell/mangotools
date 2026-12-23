import type { HomePlanInput } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import type { DrawingEntry } from '../drawingBatch.ts';
import { emptyDrawingRow, selectedDrawingRows } from '../drawingUploadRows.ts';
import { type AreaUnit, toSqFtString } from './areaConverter.ts';
import { plainNumber } from './moneyInput.ts';
import { localTodayIso, parseCalendarDate } from './siteFormat.ts';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

export interface OwnerWizardResult {
  projectName: string;
  plan: HomePlanInput;
  drawings: DrawingEntry[];
}

export const TOTAL_WIZARD_STEPS = 6;
const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;

export function areaStepLabel(unit: AreaUnit, lang: SiteLanguage): string {
  if (unit === 'gaj') {
    return lang === 'hi'
      ? 'हर मंज़िल का बना क्षेत्रफल कितना है? (गज़ / sq yd)'
      : 'Built-up area per floor (sq yd / Gaj)';
  }
  if (unit === 'sqm') {
    return lang === 'hi'
      ? 'हर मंज़िल का बना क्षेत्रफल कितना है? (वर्ग मीटर / sq m)'
      : 'Built-up area per floor (sq m)';
  }
  return pickText(s.step2Label, lang);
}

export function stepHeadingText(
  step: number,
  lang: SiteLanguage,
  areaUnit: AreaUnit = 'sqft',
): string {
  if (step === 2) return areaStepLabel(areaUnit, lang);
  const headings = [
    s.step1Label,
    s.step2Label,
    s.step3Label,
    s.step4Label,
    s.step5Label,
    s.step6Label,
  ];
  return pickText(headings[step - 1] ?? s.wizardTitle, lang);
}

function validateStep(
  step: number,
  state: {
    projectName: string;
    areaInput: string;
    areaUnit: AreaUnit;
    startDate: string;
    budget: string;
  },
  lang: SiteLanguage,
): string {
  if (step === 1 && !state.projectName.trim()) return pickText(s.step1Error, lang);
  if (step === 2 && !toSqFtString(state.areaInput, state.areaUnit))
    return pickText(s.step2Error, lang);
  if (step === 4 && !parseCalendarDate(state.startDate)) return pickText(s.step4Error, lang);
  if (step === 5 && state.budget.trim()) {
    const val = plainNumber(state.budget);
    if (!MONEY_RE.test(val) || Number(val) <= 0) return pickText(s.step5Error, lang);
  }
  return '';
}

function buildPlan(state: {
  areaInput: string;
  areaUnit: AreaUnit;
  storeys: number;
  startDate: string;
  budget?: string;
}): HomePlanInput {
  const sqFt = toSqFtString(state.areaInput, state.areaUnit) ?? '1000';
  const budget = plainNumber(state.budget ?? '');
  return {
    builtUpAreaSqFtPerFloor: sqFt,
    storeys: state.storeys,
    startDate: state.startDate,
    ...(budget ? { totalBudget: budget } : {}),
  };
}

async function toDrawingEntries(files: File[]): Promise<DrawingEntry[]> {
  const rows = await selectedDrawingRows(files, emptyDrawingRow());
  return rows
    .filter((row): row is typeof row & { file: File } => row.file !== null)
    .map((row) => ({
      file: row.file,
      sheet: {
        ...row.sheet,
        uploadedAt: new Date().toISOString(),
        sizeBytes: row.file.size,
        status: 'Uploaded' as const,
      },
    }));
}

export function useOwnerWizardState(
  lang: SiteLanguage,
  initialName: string,
  onComplete: (result: OwnerWizardResult) => Promise<void>,
  initialPlan?: HomePlanInput,
) {
  const [step, setStep] = useState(1);
  const [projectName, setProjectName] = useState(initialName);
  const [areaInput, setAreaInput] = useState(initialPlan?.builtUpAreaSqFtPerFloor ?? '1000');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sqft');
  const [storeys, setStoreys] = useState(initialPlan?.storeys ?? 2);
  const [startDate, setStartDate] = useState(() => initialPlan?.startDate ?? localTodayIso());
  const [budget, setBudget] = useState(initialPlan?.totalBudget ?? '');
  const [drawings, setDrawings] = useState<DrawingEntry[]>([]);
  const [error, setError] = useState('');

  const submitPlan = async (withBudget: boolean, withDrawings: boolean) => {
    const plan = buildPlan({
      areaInput,
      areaUnit,
      storeys,
      startDate,
      budget: withBudget ? budget : undefined,
    });
    try {
      await onComplete({
        projectName: projectName.trim(),
        plan,
        drawings: withDrawings ? drawings : [],
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : pickText(s.step5Error, lang));
    }
  };

  const handleNext = (event: Event) => {
    event.preventDefault();
    const issue = validateStep(step, { projectName, areaInput, areaUnit, startDate, budget }, lang);
    if (issue) return setError(issue);
    setError('');
    if (step < TOTAL_WIZARD_STEPS) setStep(step + 1);
    else void submitPlan(true, true);
  };

  const selectFiles = async (files: File[]) => {
    setError('');
    if (!files.length) return setDrawings([]);
    try {
      setDrawings(await toDrawingEntries(files));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : pickText(s.step2Error, lang));
    }
  };

  return {
    step,
    setStep,
    projectName,
    setProjectName,
    areaInput,
    setAreaInput,
    areaUnit,
    setAreaUnit,
    storeys,
    setStoreys,
    startDate,
    setStartDate,
    budget,
    setBudget,
    drawings,
    error,
    setError,
    submitPlan,
    handleNext,
    selectFiles,
  };
}
