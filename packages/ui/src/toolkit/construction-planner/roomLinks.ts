import type { BuildBox, BuildModel, BuildPart, BuildRoom } from '@mangotools/runtime';

function touches(b: BuildBox, room: BuildRoom) {
  const r = room.box;
  if (!r) return false;
  const [x, y, dx, dy] = room.id.split(':').at(-1)?.split(',').map(Number) ?? [];
  return b.x < x + dx && b.x + b.dx > x && b.y < y + dy && b.y + b.dy > y;
}
export function linkRooms(parts: BuildPart[], rooms: BuildRoom[], changed?: Set<string>) {
  const managed = rooms.filter((r) => /^bay:\d+:\d+,\d+,\d+,\d+$/.test(r.id) && r.box);
  if (!managed.length) return parts;
  const ids = new Set(managed.map((r) => r.id));
  return parts.map((part) => {
    if (
      !part.confirmed ||
      part.schematic ||
      !part.boxes.length ||
      part.id.startsWith('plan:') ||
      (changed && !changed.has(part.id))
    )
      return part;
    const links = managed
      .filter((r) => part.level === r.level && part.boxes.some((b) => touches(b, r)))
      .map((r) => r.id);
    const roomIds = [...new Set([...part.roomIds.filter((id) => !ids.has(id)), ...links])];
    if (roomIds.length > 50) throw Error('LIMIT');
    return { ...part, roomIds };
  });
}
export function floorDetails(model: BuildModel | undefined, level: number): Record<string, string> {
  const columns =
    model?.parts
      .filter((p) => p.level === level && p.kind === 'column' && p.confirmed)
      .flatMap((p) => p.boxes) ?? [];
  const first = columns[0];
  if (!first || columns.some((b) => b.z !== first.z || b.dz !== first.dz)) return {};
  return { base: String(first.z), height: String(first.dz) };
}
