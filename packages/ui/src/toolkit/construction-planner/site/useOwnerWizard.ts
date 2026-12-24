import type { HomePlanInput } from '@mangotools/runtime';
import { useRef, useState } from 'preact/hooks';
import type { DrawingEntry } from '../drawingBatch.ts';
import { emptyDrawingRow, selectedDrawingRows } from '../drawingUploadRows.ts';
import { spokenAmount } from './amountWords.ts';
import { type AreaUnit, convertArea, toSqFtString } from './areaConverter.ts';
import { localTodayIso, parseCalendarDate } from './siteFormat.ts';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { oddNumberQuestion } from './wizardChecks.ts';
import { wizardStrings as wz } from './wizardStrings.ts';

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
    const val = spokenAmount(state.budget);
    if (!MONEY_RE.test(val) || Number(val) <= 0) return wz.budgetError[lang];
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
  const budget = spokenAmount(state.budget ?? '');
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

/** Changing the unit there and back gives the typed number again, so nothing is lost to rounding. */
function useAreaInput(first: string) {
  const [areaInput, setText] = useState(first);
  const [areaUnit, setUnit] = useState<AreaUnit>('sqft');
  const typed = useRef<{ value: string; unit: AreaUnit }>({ value: first, unit: 'sqft' });
  return {
    areaInput,
    areaUnit,
    setAreaInput: (value: string) => {
      typed.current = { value, unit: areaUnit };
      setText(value);
    },
    changeUnit: (unit: AreaUnit) => {
      setText(convertArea(typed.current.value, typed.current.unit, unit));
      setUnit(unit);
    },
  };
}

function useWizardDrawings(setError: (text: string) => void) {
  const [drawings, setDrawings] = useState<DrawingEntry[]>([]);
  const selectFiles = async (files: File[]) => {
    setError('');
    if (!files.length) return setDrawings([]);
    try {
      setDrawings(await toDrawingEntries(files));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };
  return { drawings, selectFiles };
}

export function useOwnerWizardState(
  lang: SiteLanguage,
  initialName: string,
  onComplete: (result: OwnerWizardResult) => Promise<void>,
  initialPlan?: HomePlanInput,
  initialStoreys = 2,
) {
  const [step, setStep] = useState(1);
  const [projectName, setProjectName] = useState(initialName);
  const { areaInput, setAreaInput, areaUnit, changeUnit } = useAreaInput(
    initialPlan?.builtUpAreaSqFtPerFloor ?? '1000',
  );
  const [storeys, setStoreys] = useState(initialPlan?.storeys ?? initialStoreys);
  const [question, setQuestion] = useState('');
  const [startDate, setStartDate] = useState(() => initialPlan?.startDate ?? localTodayIso());
  const [budget, setBudget] = useState(initialPlan?.totalBudget ?? '');
  const [error, setError] = useState('');
  const { drawings, selectFiles } = useWizardDrawings(setError);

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
    const odd = oddNumberQuestion(step, { areaInput, areaUnit, budget }, lang);
    if (odd && odd !== question) return setQuestion(odd);
    setQuestion('');
    if (step < TOTAL_WIZARD_STEPS) setStep(step + 1);
    else void submitPlan(true, true);
  };

  return {
    step,
    setStep,
    projectName,
    setProjectName,
    areaInput,
    setAreaInput,
    areaUnit,
    changeUnit,
    question,
    setQuestion,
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
