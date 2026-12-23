import {
  BUILD_PART_STEPS,
  BUILD_PART_TRADE,
  type BuildModel,
  type BuildPart,
  type BuildRoom,
  type BuildTrade,
  type SiteRole,
} from '@mangotools/runtime';
import { formatTableDate } from '../site/siteFormat.ts';
import type { SiteLanguage } from '../site/siteStrings.ts';
import {
  MODEL_KIND_LABELS,
  MODEL_TRADE_LABELS,
  type ModelZone,
  modelStepLabel,
  modelText,
  PLANNED_DAY_LABELS,
  zoneLabel,
} from './modelStrings.ts';
import { roomName } from './roomNames.ts';

export const TRADE_ORDER: readonly BuildTrade[] = [
  'structure',
  'finishes',
  'openings',
  'electrical',
  'plumbing',
];

/** With a language: "23 दिस."; without: the numeric form of copied text. */
export function formatIsoDate(dateStr: string, lang?: SiteLanguage): string {
  if (lang) return formatTableDate(dateStr, lang);
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}-${m}-${y}`;
}

export function todayIsoDate(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function tomorrowIsoDate(now = new Date()): string {
  const next = new Date(now.getTime());
  next.setDate(next.getDate() + 1);
  return todayIsoDate(next);
}

export function filterVisibleParts(
  parts: BuildPart[],
  zone: ModelZone,
  roomId: string,
): BuildPart[] {
  return parts.filter(
    (p) => (zone === 'all' || String(p.level) === zone) && (!roomId || p.roomIds.includes(roomId)),
  );
}

export function shortRoomName(
  rooms: BuildRoom[],
  roomId: string | undefined,
  lang: SiteLanguage,
): string {
  if (!roomId) return '';
  const room = rooms.find((r) => r.id === roomId);
  return room ? roomName(room, lang) : '';
}

export function getPartDisplayName(
  part: BuildPart,
  rooms: BuildRoom[],
  lang: SiteLanguage,
): string {
  const kindLabel = modelText(MODEL_KIND_LABELS[part.kind], lang);
  const first = shortRoomName(rooms, part.roomIds[0], lang);
  if (part.kind === 'wall' && part.roomIds.length > 1) {
    const second = shortRoomName(rooms, part.roomIds[1], lang);
    return lang === 'hi' ? `${first} और ${second} की दीवार` : `Wall: ${first} / ${second}`;
  }
  // A slab over several rooms belongs to none of them alone.
  const shared = part.kind === 'slab' && part.roomIds.length > 1;
  const hasRoomContext = Boolean(first) && !shared && part.mark !== 'DB';
  if (hasRoomContext && part.kind !== 'footing' && part.kind !== 'column' && part.kind !== 'beam') {
    return `${first}: ${kindLabel}`;
  }
  return kindLabel;
}

export function recordPartStep(
  model: BuildModel,
  partId: string,
  entry: {
    photos?: string[];
    date: string;
    by?: string;
    note?: string;
    allowedBy?: { name: string; reason: string };
  },
): BuildModel {
  if (entry.photos && entry.photos.length > 3) throw Error('PHOTO_LIMIT');
  const photoFields = entry.photos?.length ? { photos: [...entry.photos] } : {};
  return {
    ...model,
    parts: model.parts.map((part) => {
      if (part.id !== partId || !part.confirmed) return part;
      const steps = BUILD_PART_STEPS[part.kind];
      if (part.log.length >= steps.length) return part;
      const stepIndex = part.log.length;
      const cleanBy = entry.by?.trim() || undefined;
      const cleanNote = entry.note?.trim() || undefined;

      const logEntry = {
        ...photoFields,
        id: `${partId}-s${stepIndex}-${Date.now().toString(36)}`,
        step: stepIndex,
        date: entry.date,
        ...(cleanBy ? { by: cleanBy } : {}),
        ...(cleanNote ? { note: cleanNote } : {}),
        ...(entry.allowedBy ? { allowedBy: entry.allowedBy } : {}),
      };
      return { ...part, plannedFor: undefined, log: [...part.log, logEntry] };
    }),
  };
}

export function undoLastPartStep(
  model: BuildModel,
  partId: string,
  photoStepId?: string,
): BuildModel {
  return {
    ...model,
    parts: model.parts.map((part) => {
      if (part.id !== partId || part.log.length === 0) return part;
      const last = part.log.at(-1);
      if ((last?.photos?.length || photoStepId) && photoStepId !== last?.id)
        throw Error('CONFIRM_STEP');
      return { ...part, log: part.log.slice(0, -1) };
    }),
  };
}

export function togglePartPlanned(model: BuildModel, partId: string, planDate: string): BuildModel {
  return {
    ...model,
    parts: model.parts.map((part) => {
      if (part.id !== partId) return part;
      // Pressing again on missed work plans it afresh in place of dropping it.
      const live = part.plannedFor && part.plannedFor >= todayIsoDate();
      return { ...part, plannedFor: live ? undefined : planDate };
    }),
  };
}

export interface TradeProgressRow {
  trade: BuildTrade;
  percent: number;
  count: number;
}

export function computeTradeProgress(parts: BuildPart[]): TradeProgressRow[] {
  return TRADE_ORDER.map((trade) => {
    const matching = parts.filter((p) => BUILD_PART_TRADE[p.kind] === trade);
    if (!matching.length) return { trade, percent: 0, count: 0 };
    const total = matching.reduce((sum, p) => sum + BUILD_PART_STEPS[p.kind].length, 0);
    const done = matching.reduce((sum, p) => sum + p.log.length, 0);
    return { trade, percent: total ? Math.round((done / total) * 100) : 0, count: matching.length };
  }).filter((row) => row.count > 0);
}

export interface RecentLogItem {
  part: BuildPart;
  stepKey: string;
  date: string;
  by?: string;
  note?: string;
}

export function getRecentWork(parts: BuildPart[], limit = 6): RecentLogItem[] {
  const items: RecentLogItem[] = [];
  for (const part of parts) {
    const steps = BUILD_PART_STEPS[part.kind];
    for (const entry of part.log) {
      const stepKey = steps[entry.step];
      if (!stepKey) continue;
      items.push({ part, stepKey, date: entry.date, by: entry.by, note: entry.note });
    }
  }
  return items.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, limit);
}

export type PlannedDay = 'missed' | 'today' | 'tomorrow' | 'later';

/** A plan for tomorrow becomes today's work next morning, and missed work after that. */
export function plannedDay(plannedFor: string, today = todayIsoDate()): PlannedDay {
  if (plannedFor < today) return 'missed';
  if (plannedFor === today) return 'today';
  const next = new Date(`${today}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return plannedFor === next.toISOString().slice(0, 10) ? 'tomorrow' : 'later';
}

export function plannedDayText(plannedFor: string, lang: SiteLanguage, today?: string): string {
  return modelText(PLANNED_DAY_LABELS[plannedDay(plannedFor, today)], lang);
}

export function getPlannedWork(parts: BuildPart[]): BuildPart[] {
  return parts.filter(
    (p) => Boolean(p.plannedFor) && p.log.length < BUILD_PART_STEPS[p.kind].length,
  );
}

export function buildScopeLabel(
  zone: ModelZone,
  roomId: string,
  rooms: BuildRoom[],
  lang: SiteLanguage,
  parts: BuildPart[],
): string {
  const zoneText = zoneLabel(zone, parts, lang);
  if (!roomId) return zoneText;
  const shortRoom = shortRoomName(rooms, roomId, lang);
  return shortRoom ? `${zoneText}, ${shortRoom}` : zoneText;
}

export function buildSectionReportText(opts: {
  parts: BuildPart[];
  rooms: BuildRoom[];
  zone: ModelZone;
  roomId: string;
  lang: SiteLanguage;
  role: SiteRole;
  date?: string;
}): string {
  const { parts, rooms, zone, roomId, lang, role, date = todayIsoDate() } = opts;
  const scope = buildScopeLabel(zone, roomId, rooms, lang, parts);
  const trades = computeTradeProgress(parts)
    .map((r) => `${modelText(MODEL_TRADE_LABELS[r.trade], lang)}: ${r.percent}%`)
    .join(', ');
  const recent = getRecentWork(parts)
    .map((item) => {
      const label = `${getPartDisplayName(item.part, rooms, lang)} (${item.part.mark})`;
      const step = modelStepLabel(item.stepKey, role, lang);
      return `✓ ${formatIsoDate(item.date)} ${label}: ${step}${item.note ? ` (${item.note})` : ''}`;
    })
    .join('\n');
  const tomorrow = getPlannedWork(parts)
    .map((p) => {
      const label = `${getPartDisplayName(p, rooms, lang)} (${p.mark})`;
      const step = modelStepLabel(BUILD_PART_STEPS[p.kind][p.log.length] ?? '', role, lang);
      return `• ${plannedDayText(p.plannedFor ?? '', lang)}: ${label}: ${step}`;
    })
    .join('\n');
  const header =
    lang === 'hi'
      ? `साइट रिपोर्ट · ${scope} · ${formatIsoDate(date)}`
      : `Site report · ${scope} · ${formatIsoDate(date)}`;
  const recentHeading = lang === 'hi' ? 'हाल में हुआ:' : 'Recent work:';
  const tomHeading = lang === 'hi' ? 'तय किया हुआ काम:' : 'Planned work:';
  return `${header}\n${trades}\n\n${recentHeading}\n${recent || '-'}\n\n${tomHeading}\n${tomorrow || '-'}`;
}
