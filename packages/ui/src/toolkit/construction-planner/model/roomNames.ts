import type { BuildRoom } from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';
export const ROOM_DEFS = [
  { id: 'r0', name: 'Kitchen', nameHi: 'रसोई', i: 0, j: 0 },
  { id: 'r1', name: 'Living', nameHi: 'बैठक', i: 1, j: 0 },
  { id: 'r2', name: 'Stair + toilet', nameHi: 'सीढ़ी व बाथरूम', i: 0, j: 1 },
  { id: 'r3', name: 'Bedroom', nameHi: 'सोने का कमरा', i: 1, j: 1 },
] as const;
export function roomName(room: BuildRoom, lang: SiteLanguage) {
  const old = ROOM_DEFS.find((d) => d.id === room.id && room.name === `${d.name} / ${d.nameHi}`);
  const value = old ?? room;
  return lang === 'hi' ? (value.nameHi ?? value.name) : value.name;
}
