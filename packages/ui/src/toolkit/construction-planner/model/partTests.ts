/** Leak and electrical tests: what is asked, what counts as passed, and what a failure is saved as. */
import {
  BUILD_PART_STEPS,
  type BuildModel,
  type BuildPart,
  type PartTestResult,
  type SiteRole,
} from '@mangotools/runtime';
import { plainNumber } from '../site/moneyInput.ts';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { createPartFault } from './partFaults.ts';
import { partTestStrings as ts } from './partTestStrings.ts';

/** Below this the wiring is not safe to switch on (500 V DC test, IS 732). */
export const MIN_INSULATION = 1;

/** supply = pump test, drain = filled with water, circuit = wiring, earth = earth electrode. */
export type TestKind = 'supply' | 'drain' | 'circuit' | 'earth';

/** The test the next step of this part is, or null for ordinary work. */
export function nextTest(part: BuildPart): TestKind | null {
  const step = (BUILD_PART_STEPS[part.kind] as readonly string[])[part.log.length];
  if (step === 'pressure-test')
    return part.kind === 'cold-water' || part.kind === 'hot-water' ? 'supply' : 'drain';
  if (step !== 'fittings-test') return null;
  return part.kind === 'earthing' ? 'earth' : 'circuit';
}

export interface TestDraft {
  passed: '' | 'yes' | 'no';
  earthJoined: '' | 'yes' | 'no';
  rccbTripped: '' | 'yes' | 'no';
  pressure: string;
  minutes: string;
  insulation: string;
  earthOhm: string;
}

export const EMPTY_TEST: TestDraft = {
  passed: '',
  earthJoined: '',
  rccbTripped: '',
  pressure: '',
  minutes: '',
  insulation: '',
  earthOhm: '',
};

const NUMBERS = ['pressure', 'minutes', 'insulation', 'earthOhm'] as const;

/** The number boxes that belong to each test. */
export const TEST_NUMBERS: Readonly<Record<TestKind, readonly (typeof NUMBERS)[number][]>> = {
  supply: ['pressure', 'minutes'],
  drain: ['minutes'],
  circuit: ['insulation'],
  earth: ['earthOhm'],
};

/** Zero counts: a dead short really reads 0 MΩ. */
const isReading = (typed: string) => /^\d{1,12}(\.\d{1,4})?$/.test(plainNumber(typed));

/** The engineer also answers for the earth wire and the RCCB of a circuit. */
function isAnswered(kind: TestKind, draft: TestDraft, role: SiteRole): boolean {
  if (draft.passed !== 'yes') return false;
  return role === 'owner' || kind !== 'circuit' || Boolean(draft.earthJoined && draft.rccbTripped);
}

type Reading =
  | { state: 'missing' | 'badNumber' }
  | { state: 'failed'; reason: string }
  | { state: 'passed'; result: PartTestResult };

function lowInsulation(draft: TestDraft): boolean {
  return Boolean(draft.insulation) && Number(plainNumber(draft.insulation)) < MIN_INSULATION;
}

function failure(kind: TestKind, draft: TestDraft, lang: SiteLanguage): string {
  if (kind === 'supply' || kind === 'drain') return draft.passed === 'no' ? ts.leakFound[lang] : '';
  if (kind === 'circuit' && lowInsulation(draft)) return ts.lowInsulation[lang];
  if (draft.earthJoined === 'no') return ts.earthOpen[lang];
  if (draft.rccbTripped === 'no') return ts.rccbDead[lang];
  return draft.passed === 'no' ? ts.testFailed[lang] : '';
}

/** A bad reading is never lost and never ticked: it becomes a fault with its numbers. */
export function readTest(
  kind: TestKind,
  draft: TestDraft,
  lang: SiteLanguage,
  role: SiteRole,
): Reading {
  const filled = TEST_NUMBERS[kind].filter((key) => draft[key].trim());
  if (filled.some((key) => !isReading(draft[key]))) return { state: 'badNumber' };
  const reason = failure(kind, draft, lang);
  if (reason) {
    const numbers = filled.map((key) => `${ts[key][lang]}: ${plainNumber(draft[key])}`);
    return { state: 'failed', reason: [reason, ...numbers].join(' · ') };
  }
  if (!isAnswered(kind, draft, role)) return { state: 'missing' };
  const result: PartTestResult = Object.fromEntries(
    filled.map((key) => [key, plainNumber(draft[key])]),
  );
  if (draft.earthJoined === 'yes') result.earthJoined = true;
  if (draft.rccbTripped === 'yes') result.rccbTripped = true;
  return { state: 'passed', result };
}

export function saveFailedTest(
  model: BuildModel,
  entry: { partId: string; reason: string; date: string; by: string; photos?: string[] },
): BuildModel {
  const part = model.parts.find((p) => p.id === entry.partId);
  if (!part?.confirmed) return model;
  return createPartFault(model, {
    partId: part.id,
    ...(part.roomIds[0] ? { roomId: part.roomIds[0] } : {}),
    description: entry.reason,
    date: entry.date,
    by: entry.by,
    ...(entry.photos ? { photos: entry.photos } : {}),
  });
}

/** "Passed · 6 kg/cm² · 30 minutes" for history, the stage and the print. */
export function testText(result: PartTestResult, lang: SiteLanguage): string {
  const numbers = NUMBERS.flatMap((key) =>
    result[key] ? [`${ts[key][lang]}: ${result[key]}`] : [],
  );
  return [
    ts.passedWord[lang],
    ...numbers,
    ...(result.earthJoined ? [ts.earthJoined[lang]] : []),
    ...(result.rccbTripped ? [ts.rccbTripped[lang]] : []),
  ].join(' · ');
}

/** Why this day cannot be right for the next step, if it cannot. */
export function isStepDateWrong(part: BuildPart, date: string, today: string): boolean {
  const last = part.log.at(-1)?.date;
  return date > today || (last !== undefined && date < last);
}
