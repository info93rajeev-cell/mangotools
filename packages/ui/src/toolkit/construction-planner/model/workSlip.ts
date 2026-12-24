import {
  BUILD_PART_STEPS,
  BUILD_PART_TRADE,
  type BuildPart,
  type BuildRoom,
  type BuildTrade,
  type PartFault,
} from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { formatIsoDate, plannedDayText, shortRoomName, todayIsoDate } from './modelActions.ts';
import { describePartGuard, type PartGuards } from './modelGuards.ts';
import {
  MODEL_TRADE_LABELS,
  type ModelZone,
  modelStepLabel,
  modelText,
  modelStrings as ms,
  zoneLabel,
} from './modelStrings.ts';
import { faultStatusText, partFaultStrings as fs } from './partFaultStrings.ts';
import { partTitle, slipFacts } from './partLabels.ts';
import { workSlipStrings as ws } from './workSlipStrings.ts';

export interface WorkSlipFault {
  id: string;
  partId: string;
  mark: string;
  description: string;
  status: string;
  dueDate?: string;
}

/** Whose work it is, as people say it on site. Frame work belongs to none of these. */
export type SlipTrade =
  | 'electric'
  | 'water'
  | 'masonry'
  | 'plaster'
  | 'tile'
  | 'paint'
  | 'doors'
  | 'frame';

export interface WorkSlipItem {
  id: string;
  name: string;
  /** Wire, breaker, pipe and slope. Says so when the size is not written. */
  facts: string;
  slipTrade: SlipTrade;
  nextStep: string;
  blockedBy: string;
  stepsDone: number;
  stepsTotal: number;
  /** Key of the next step, so a slip can hold one kind of work only. */
  stepKey: string;
  /** Today, tomorrow, missed, with its date. Empty when not planned. */
  planned: string;
}

export interface WorkSlipData {
  projectName: string;
  floor: string;
  room: string;
  trade: string;
  date: string;
  worker?: string;
  done: WorkSlipItem[];
  running: WorkSlipItem[];
  tomorrow: WorkSlipItem[];
  notStarted: WorkSlipItem[];
  openFaults: WorkSlipFault[];
}

function slipTradeOf(part: BuildPart, stepKey: string): SlipTrade {
  const trade = BUILD_PART_TRADE[part.kind];
  if (trade === 'electrical') return 'electric';
  if (trade === 'plumbing') return 'water';
  if (trade === 'openings') return 'doors';
  if (part.kind === 'floor') return 'tile';
  if (part.kind !== 'wall') return 'frame';
  if (stepKey === 'plaster' || stepKey === 'paint') return stepKey;
  return 'masonry';
}

function toSlipItem(
  part: BuildPart,
  allParts: readonly BuildPart[],
  rooms: BuildRoom[],
  guards: PartGuards,
  lang: SiteLanguage,
  today: string,
  floorsFrom: readonly BuildPart[] | undefined,
): WorkSlipItem {
  const steps = BUILD_PART_STEPS[part.kind];
  const stepsDone = part.log.length;
  const nextStepKey = steps[stepsDone];
  const guard =
    stepsDone < steps.length
      ? describePartGuard(part, allParts, rooms, guards, lang)
      : { blocked: false, message: '', note: '', hardLock: false };
  return {
    id: part.id,
    name: partTitle(part, rooms, lang, floorsFrom),
    facts: slipFacts(part, lang, rooms),
    slipTrade: slipTradeOf(part, nextStepKey ?? ''),
    nextStep: nextStepKey
      ? modelStepLabel(nextStepKey, 'owner', lang, part.kind)
      : modelText(ms.allDone, lang),
    blockedBy: guard.message,
    stepsDone,
    stepsTotal: steps.length,
    stepKey: nextStepKey ?? '',
    planned: part.plannedFor
      ? `${plannedDayText(part.plannedFor, lang, today)} · ${formatIsoDate(part.plannedFor)}`
      : '',
  };
}

const faultPlace = (part: BuildPart | undefined, rooms: BuildRoom[], lang: SiteLanguage) =>
  part ? partTitle(part, rooms, lang) : '';

export function buildWorkSlipData(opts: {
  projectName: string;
  filteredParts: readonly BuildPart[];
  allParts: readonly BuildPart[];
  rooms: BuildRoom[];
  faults?: readonly PartFault[];
  zone: ModelZone;
  roomId: string;
  trade: '' | BuildTrade;
  guards: PartGuards;
  lang: SiteLanguage;
  date?: string;
}): WorkSlipData {
  const { projectName, filteredParts, allParts, rooms, faults, zone, roomId, trade, guards, lang } =
    opts;
  const date = opts.date ?? todayIsoDate();
  const room = roomId
    ? shortRoomName(rooms, roomId, lang) || modelText(ms.allRooms, lang)
    : modelText(ms.allRooms, lang);
  const tradeText = trade
    ? modelText(MODEL_TRADE_LABELS[trade], lang)
    : modelText(ms.allTrades, lang);
  const done: WorkSlipItem[] = [];
  const running: WorkSlipItem[] = [];
  const tomorrow: WorkSlipItem[] = [];
  const notStarted: WorkSlipItem[] = [];
  // On a slip for the whole house every line also names its floor.
  const floorsFrom = zone === 'all' ? allParts : undefined;

  for (const part of filteredParts) {
    const stepsTotal = BUILD_PART_STEPS[part.kind].length;
    const item = toSlipItem(part, allParts, rooms, guards, lang, date, floorsFrom);
    if (part.log.length >= stepsTotal) {
      done.push(item);
    } else if (part.plannedFor) {
      tomorrow.push(item);
    } else if (part.log.length > 0) {
      running.push(item);
    } else if (part.confirmed) {
      notStarted.push(item);
    }
  }

  const partById = new Map(filteredParts.map((p) => [p.id, p]));
  const openFaults: WorkSlipFault[] = (faults ?? [])
    .filter((f) => f.status !== 'closed' && partById.has(f.partId))
    .map((f) => ({
      id: f.id,
      partId: f.partId,
      mark: faultPlace(partById.get(f.partId), rooms, lang),
      description: f.description,
      status: faultStatusText(f.status, lang),
      ...(f.dueDate ? { dueDate: f.dueDate } : {}),
    }));

  return {
    projectName,
    floor: zoneLabel(zone, allParts, lang),
    room,
    trade: tradeText,
    date,
    done,
    running,
    tomorrow,
    notStarted,
    openFaults,
  };
}

function formatSlipList(
  heading: string,
  items: readonly WorkSlipItem[],
  lang: SiteLanguage,
): string {
  if (!items.length) return `${heading}:\n- ${modelText(ws.emptyList, lang)}`;
  const lines = items.map((item) => {
    const when = item.planned ? `[${item.planned}] ` : '';
    const facts = item.facts ? `\n  ${item.facts}` : '';
    const base = `• ${when}${item.name}: ${item.nextStep}${facts}`;
    const blocked = item.blockedBy
      ? `\n  ${modelText(ws.mustFinishFirstLabel, lang)}: ${item.blockedBy}`
      : '';
    return `${base}${blocked}`;
  });
  return `${heading}:\n${lines.join('\n')}`;
}

export interface SlipChoice {
  /** Empty until chosen, "all" for the full list. */
  trade: '' | 'all' | SlipTrade;
  stepKey: string;
  worker: string;
  /** Undefined: show work not started only when nothing else is on the slip. */
  withNotStarted?: boolean | undefined;
}

const keepFor = (choice: SlipChoice) => (item: WorkSlipItem) =>
  (choice.trade === '' || choice.trade === 'all' || item.slipTrade === choice.trade) &&
  (!choice.stepKey || item.stepKey === choice.stepKey);

/** Only one worker's kind of work, with the worker's name on it. Finished work stays a count. */
export function slipFor(slip: WorkSlipData, choice: SlipChoice): WorkSlipData {
  const keep = keepFor(choice);
  const running = slip.running.filter(keep);
  const tomorrow = slip.tomorrow.filter(keep);
  const waiting = slip.notStarted.filter(keep);
  const show = choice.withNotStarted ?? running.length + tomorrow.length === 0;
  const done = slip.done.filter(keepFor({ ...choice, stepKey: '' }));
  const notStarted = show ? waiting : [];
  // A fault on somebody else's work does not belong on this slip.
  const onSlip = new Set([...running, ...tomorrow, ...waiting, ...done].map((item) => item.id));
  return {
    ...slip,
    worker: choice.worker.trim(),
    done,
    running,
    tomorrow,
    notStarted,
    openFaults: slip.openFaults.filter((fault) => onSlip.has(fault.partId)),
  };
}

export const hasElectricWork = (slip: WorkSlipData) =>
  [...slip.running, ...slip.tomorrow, ...slip.notStarted].some(
    (item) => item.slipTrade === 'electric',
  );

export function buildWorkSlipText(slip: WorkSlipData, lang: SiteLanguage): string {
  const header = [
    `${modelText(ws.title, lang)} · ${slip.projectName}`,
    ...(slip.worker ? [`${modelText(ws.workerLabel, lang)}: ${slip.worker}`] : []),
    `${modelText(ws.floorLabel, lang)}: ${slip.floor} · ${modelText(ws.roomLabel, lang)}: ${slip.room}`,
    `${modelText(ws.tradeLabel, lang)}: ${slip.trade} · ${modelText(ws.dateLabel, lang)}: ${formatIsoDate(slip.date)}`,
    ...(hasElectricWork(slip) ? [`⚠ ${modelText(ws.powerOff, lang)}`] : []),
  ].join('\n');
  const lists: [heading: string, items: WorkSlipItem[]][] = [
    [modelText(ws.tomorrowHeading, lang), slip.tomorrow],
    [modelText(ws.runningHeading, lang), slip.running],
    [modelText(ws.notStartedHeading, lang), slip.notStarted],
  ];
  const filled = lists.filter(([, items]) => items.length > 0);
  const sections = [
    ...(filled.length ? filled : lists.slice(0, 1)).map(([heading, items]) =>
      formatSlipList(heading, items, lang),
    ),
    `${modelText(ws.doneHeading, lang)}: ${slip.done.length}`,
  ].join('\n\n');
  return `${header}\n\n${sections}${faultText(slip, lang)}`;
}

function faultText(slip: WorkSlipData, lang: SiteLanguage): string {
  if (!slip.openFaults.length) return '';
  const lines = slip.openFaults.map((f) => {
    const due = f.dueDate ? `, ${fs.duePrefix[lang]}${formatIsoDate(f.dueDate)}` : '';
    return `• ${f.mark ? `${f.mark}: ` : ''}${f.description} (${f.status}${due})`;
  });
  return `\n\n${fs.workSlipHeading[lang]}:\n${lines.join('\n')}`;
}
