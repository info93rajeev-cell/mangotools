/** Plain names for parts: which room, what it is, and what is written about its size. */
import { BUILD_PART_TRADE, type BuildPart, type BuildRoom } from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { MODEL_KIND_LABELS, modelText, zoneLabel } from './modelStrings.ts';
import { roomName } from './roomNames.ts';
import { partWarnings } from './roomWorkRules.ts';
import { workText } from './roomWorkStrings.ts';

/** A circuit is known by what it feeds, such as a geyser, when that is written. */
function kindName(part: BuildPart, lang: SiteLanguage): string {
  const kind = modelText(MODEL_KIND_LABELS[part.kind], lang);
  const feeds = part.facts?.name;
  return feeds ? `${feeds} (${kind})` : kind;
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
  const kindLabel = kindName(part, lang);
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

/** The mark on the drawing. Room work has none, only the circuit number a person wrote. */
export function partMark(part: BuildPart): string {
  return part.schematic ? (part.facts?.circuit ?? '') : part.mark;
}

/** Room, name and mark in one line. The floor is added where several floors are listed. */
export function partTitle(
  part: BuildPart,
  rooms: BuildRoom[],
  lang: SiteLanguage,
  floorFrom?: readonly BuildPart[],
): string {
  const name = getPartDisplayName(part, rooms, lang);
  const mark = partMark(part);
  const floor = floorFrom ? ` · ${zoneLabel(String(part.level), floorFrom, lang)}` : '';
  return `${name}${mark && mark !== 'DB' ? ` (${mark})` : ''}${floor}`;
}

const FACT_ORDER = [
  'size',
  'litres',
  'pipe',
  'material',
  'slope',
  'circuit',
  'wire',
  'breaker',
  'ways',
  'main',
  'rccb',
  'type',
  'bars',
  'note',
] as const;

/** 1:57 is read aloud as "1 in 57". */
export function slopeText(slope: string, lang: SiteLanguage): string {
  const run = /^1\s*:\s*(\d+(?:\.\d+)?)$/.exec(slope)?.[1];
  if (!run) return slope;
  return lang === 'hi' ? `1 में ${run}` : `1 in ${run}`;
}

/** Every written fact with its label, in the order a worker needs them. */
export function partFacts(part: BuildPart, lang: SiteLanguage): [label: string, value: string][] {
  return FACT_ORDER.flatMap((key): [string, string][] => {
    const value = part.facts?.[key];
    if (!value) return [];
    return [[workText(`fact-${key}`, lang), key === 'slope' ? slopeText(value, lang) : value]];
  });
}

/** Size line for a work slip. A missing size is said aloud, so nobody guesses it. */
export function slipFacts(
  part: BuildPart,
  lang: SiteLanguage,
  rooms: readonly BuildRoom[] = [],
): string {
  const facts = partFacts(part, lang).map(([label, value]) => `${label}: ${value}`);
  // The worker never sees the form, so its warnings go out with the sizes.
  const warnings = partWarnings(part, rooms).map((code) => `⚠ ${workText(code, lang)}`);
  if (facts.length) return [...facts, ...warnings].join(' · ');
  const trade = BUILD_PART_TRADE[part.kind];
  if (trade !== 'electrical' && trade !== 'plumbing') return '';
  return workText(trade === 'electrical' ? 'noWire' : 'noPipe', lang);
}
