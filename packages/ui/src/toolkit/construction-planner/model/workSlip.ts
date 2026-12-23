import {
  BUILD_PART_STEPS,
  type BuildPart,
  type BuildRoom,
  type BuildTrade,
  type PartFault,
} from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';
import {
  formatIsoDate,
  getPartDisplayName,
  plannedDayText,
  shortRoomName,
  todayIsoDate,
} from './modelActions.ts';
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
import { workSlipStrings as ws } from './workSlipStrings.ts';

export interface WorkSlipFault {
  id: string;
  mark: string;
  description: string;
  status: string;
  dueDate?: string;
}

export interface WorkSlipItem {
  id: string;
  mark: string;
  name: string;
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
  openFaults: WorkSlipFault[];
}

function toSlipItem(
  part: BuildPart,
  allParts: readonly BuildPart[],
  rooms: BuildRoom[],
  guards: PartGuards,
  lang: SiteLanguage,
  today: string,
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
    mark: part.mark,
    name: getPartDisplayName(part, rooms, lang),
    nextStep: nextStepKey
      ? modelStepLabel(nextStepKey, 'owner', lang)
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

  for (const part of filteredParts) {
    const stepsTotal = BUILD_PART_STEPS[part.kind].length;
    const item = toSlipItem(part, allParts, rooms, guards, lang, date);
    if (part.log.length >= stepsTotal) {
      done.push(item);
    } else if (part.plannedFor) {
      tomorrow.push(item);
    } else if (part.log.length > 0) {
      running.push(item);
    }
  }

  const partById = new Map(filteredParts.map((p) => [p.id, p]));
  const openFaults: WorkSlipFault[] = (faults ?? [])
    .filter((f) => f.status !== 'closed' && partById.has(f.partId))
    .map((f) => ({
      id: f.id,
      mark: partById.get(f.partId)?.mark ?? '',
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
    const base = `• ${when}${item.name} (${item.mark}) — ${item.nextStep}`;
    const blocked = item.blockedBy
      ? `\n  ${modelText(ws.mustFinishFirstLabel, lang)}: ${item.blockedBy}`
      : '';
    return `${base}${blocked}`;
  });
  return `${heading}:\n${lines.join('\n')}`;
}

/** Only one worker's kind of work, with the worker's name on it. Finished work stays a count. */
export function slipFor(slip: WorkSlipData, stepKey: string, worker: string): WorkSlipData {
  const keep = (item: WorkSlipItem) => !stepKey || item.stepKey === stepKey;
  return {
    ...slip,
    worker: worker.trim(),
    running: slip.running.filter(keep),
    tomorrow: slip.tomorrow.filter(keep),
  };
}

export function buildWorkSlipText(slip: WorkSlipData, lang: SiteLanguage): string {
  const header = [
    `${modelText(ws.title, lang)} · ${slip.projectName}`,
    ...(slip.worker ? [`${modelText(ws.workerLabel, lang)}: ${slip.worker}`] : []),
    `${modelText(ws.floorLabel, lang)}: ${slip.floor} · ${modelText(ws.roomLabel, lang)}: ${slip.room}`,
    `${modelText(ws.tradeLabel, lang)}: ${slip.trade} · ${modelText(ws.dateLabel, lang)}: ${formatIsoDate(slip.date)}`,
  ].join('\n');
  const sections = [
    formatSlipList(modelText(ws.tomorrowHeading, lang), slip.tomorrow, lang),
    formatSlipList(modelText(ws.runningHeading, lang), slip.running, lang),
    `${modelText(ws.doneHeading, lang)}: ${slip.done.length}`,
  ].join('\n\n');
  const faultSection = slip.openFaults.length
    ? `\n\n${fs.workSlipHeading[lang]}:\n${slip.openFaults
        .map(
          (f) =>
            `• ${f.mark ? `${f.mark}: ` : ''}${f.description} (${f.status}${
              f.dueDate ? `, ${fs.duePrefix[lang]}${formatIsoDate(f.dueDate)}` : ''
            })`,
        )
        .join('\n')}`
    : '';
  return `${header}\n\n${sections}${faultSection}`;
}

function dataUrlToJpegFile(dataUrl: string, fileName: string): File | null {
  try {
    const [head, body] = dataUrl.split(',');
    if (!head || !body) return null;
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], fileName, { type: 'image/jpeg' });
  } catch {
    return null;
  }
}

export function downloadDataUrl(dataUrl: string, fileName: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  a.click();
}

export type WorkSlipShareStatus = 'shared' | 'downloaded-copied' | 'copied' | 'failed';

export async function shareWorkSlip(
  slip: WorkSlipData,
  imageDataUrl: string | null,
  lang: SiteLanguage,
): Promise<WorkSlipShareStatus> {
  const text = buildWorkSlipText(slip, lang);
  const fileName = `work-slip-${slip.date}.jpg`;
  const file = imageDataUrl ? dataUrlToJpegFile(imageDataUrl, fileName) : null;
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav?.share && file && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ title: modelText(ws.title, lang), text, files: [file] });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'failed';
    }
  }
  let copied = false;
  try {
    await nav?.clipboard?.writeText(text);
    copied = true;
  } catch {
    copied = false;
  }
  if (imageDataUrl) {
    downloadDataUrl(imageDataUrl, fileName);
    return copied ? 'downloaded-copied' : 'failed';
  }
  return copied ? 'copied' : 'failed';
}
