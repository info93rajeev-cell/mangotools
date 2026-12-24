import {
  type BuildBox,
  type BuildModel,
  type BuildPart,
  type BuildRoom,
  getWorkerHost,
} from '@mangotools/runtime';
export type Point = { x: string; y: string };
export type Item = {
  layer: string;
  kind: string;
  points: Point[];
  radius?: string;
  start?: string;
  end?: string;
  text?: string;
  closed?: boolean;
};
export type Drawing = {
  entities: Item[];
  extents: { min: Point; max: Point } | null;
  insUnits: number | null;
  mmPerUnit: string | null;
  dimension: {
    drawingLength: string;
    writtenMm: string;
    scaledMm: string | null;
    agrees: boolean | null;
  } | null;
};
export const roles = [
  'walls',
  'windows',
  'doors',
  'labels',
  'dimensions',
  'section',
  'ignore',
] as const;
export type Layer = { layer: string; role: (typeof roles)[number] };
type Room = BuildRoom & {
  box: BuildBox;
  door: boolean;
  outside: boolean;
  written?: string[];
  differs: boolean;
};
export type Review = {
  rooms: Room[];
  parts: (BuildPart & { exterior: boolean })[];
  suggested: Layer[];
  stairs: { treadMm: string; riserMm: string }[];
  unread: { at: Point | null; reason: string; layer: string }[];
};
export type Fields = Record<string, string>;
async function run<T>(op: string, input: unknown) {
  const result = await getWorkerHost().run(op, input, {});
  if (!result.ok) throw Error(result.error.code);
  return result.value as T;
}
export async function load(text: string) {
  const drawing = await run<Drawing>('civil.drawing.dxf-entities@1', { text });
  const { suggested } = await run<Review>('civil.building.dxf-plan@1', { text, level: 0 });
  return { drawing, suggested };
}
export function initial(d: Drawing): Fields {
  const dim = d.dimension;
  return {
    level: '0',
    baseMm: '0',
    drawingLength: dim?.drawingLength ?? '',
    actualMm: dim?.writtenMm ?? '',
    left: d.extents?.min.x ?? '',
    right: d.extents?.max.x ?? '',
    bottom: d.extents?.min.y ?? '',
    top: d.extents?.max.y ?? '',
  };
}
export function review(text: string, layers: Layer[], f: Fields) {
  const {
    level,
    left,
    bottom,
    right,
    top,
    drawingLength,
    actualMm,
    baseMm,
    wallMm,
    doorMm,
    sillMm,
    headMm,
    overhangMm,
    thicknessMm,
  } = f;
  const marks = new Set(
    Object.keys(f)
      .filter((k) => /^W\d+(head)?$/.test(k) && f[k])
      .map((k) => k.replace('head', '')),
  );
  const overrides = [...marks].map((mark) => ({
    mark,
    sillMm: f[mark] || sillMm,
    headMm: f[`${mark}head`] || headMm,
  }));
  return run<Review>('civil.building.dxf-plan@1', {
    text,
    layers,
    level: Number(level),
    area: { min: { x: left, y: bottom }, max: { x: right, y: top } },
    known: { drawingLength, actualMm, confirmed: f.confirm === 'yes' },
    heights: {
      baseMm,
      wallMm,
      doorMm,
      windowSize: { sillMm, headMm },
      confirmed: f.confirm === 'yes',
      overrides,
      ...(thicknessMm || overhangMm ? { slab: { overhangMm, thicknessMm } } : {}),
    },
  });
}
/** Top of what is already saved below this floor, so a new floor never lands inside it. */
export function floorBase(model: BuildModel | undefined, level: number): string | null {
  const tops = (model?.parts ?? [])
    .filter((p) => p.level === level - 1 && (p.kind === 'slab' || p.kind === 'wall'))
    .flatMap((p) => p.boxes.map((b) => Number(b.z) + Number(b.dz)));
  return tops.length ? String(Math.round(Math.max(...tops))) : null;
}

export function accept(model: BuildModel | undefined, review: Review, sheet: string): BuildModel {
  const rooms = [...(model?.rooms ?? [])],
    parts = [...(model?.parts ?? [])];
  const level = review.parts[0]?.level;
  if (level === undefined) throw Error('EMPTY');
  const below = floorBase(model, level);
  const lowest = Math.min(
    ...review.parts
      .filter((p) => p.kind === 'wall')
      .flatMap((p) => p.boxes.map((b) => Number(b.z))),
  );
  if (below !== null && lowest < Number(below) - 1) throw Error('OVERLAP');
  const prior = parts.filter((p) => p.level === level && p.dxfDrawingId);
  if (
    prior.some((p) => p.dxfDrawingId !== sheet) ||
    parts.some((p) => p.dxfDrawingId === sheet && p.level !== level)
  )
    throw Error('FLOOR');
  const ids = new Set(review.rooms.map((r) => r.id));
  const used = rooms.filter((r) => r.id.startsWith(`dxf:${String(level)}:`));
  if (
    used.some((r) => !ids.has(r.id)) ||
    prior.some(
      (p) =>
        !review.parts.some(
          (n) => p.id === n.id && JSON.stringify(n.boxes) === JSON.stringify(p.boxes),
        ),
    )
  )
    throw Error('CHANGED');
  for (const { id, name, level, box } of review.rooms)
    if (!rooms.some((r) => r.id === id)) rooms.push({ id, name, level, box });
  for (const { id, mark, kind, level, roomIds, boxes } of review.parts) {
    if (!parts.some((p) => p.id === id))
      parts.push({
        id,
        mark,
        kind,
        level,
        roomIds,
        boxes,
        dxfDrawingId: sheet,
        confirmed: true,
        log: [],
      });
  }
  return { ...model, rooms, parts };
}
