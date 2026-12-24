/** Two places every house has, although no drawing shows them as a room. */
import type { BuildModel, BuildRoom } from '@mangotools/runtime';

export const ROOF_ID = 'place:roof';
export const OUTSIDE_ID = 'place:outside';
export const isPlace = (id: string) => id === ROOF_ID || id === OUTSIDE_ID;

/** Saved with the model only once work is chosen for them. */
export function housePlaces(model: BuildModel | undefined, roofLevel: number): BuildRoom[] {
  const saved = new Set(model?.rooms.map((room) => room.id));
  const places: BuildRoom[] = [
    { id: ROOF_ID, name: 'Roof', nameHi: 'छत', level: roofLevel },
    { id: OUTSIDE_ID, name: 'Outside the house', nameHi: 'घर के बाहर', level: 0 },
  ];
  return places.filter((place) => !saved.has(place.id));
}

/** Rooms typed in by a person: no box, so their work shows in lists only. */
export function addTypedRoom(
  model: BuildModel | undefined,
  name: string,
  level: number,
): BuildModel {
  const base = model ?? { rooms: [], parts: [] };
  const clean = name.trim().slice(0, 80);
  const same = (room: BuildRoom) =>
    room.level === level && room.name.trim().toLowerCase() === clean.toLowerCase();
  if (!clean) throw Error('ROOM_NAME');
  if (base.rooms.some(same)) throw Error('ROOM_SAME');
  if (base.rooms.length >= 500) throw Error('LIMIT');
  const id = `typed:${crypto.randomUUID()}`;
  return { ...base, rooms: [...base.rooms, { id, name: clean, level }] };
}

/** Only a typed room without any work can be taken away again. */
export function canRemoveRoom(model: BuildModel, room: BuildRoom): boolean {
  return room.id.startsWith('typed:') && !model.parts.some((p) => p.roomIds.includes(room.id));
}

export function removeTypedRoom(model: BuildModel, id: string): BuildModel {
  const room = model.rooms.find((r) => r.id === id);
  if (!room || !canRemoveRoom(model, room)) throw Error('ROOM');
  return { ...model, rooms: model.rooms.filter((r) => r.id !== id) };
}
