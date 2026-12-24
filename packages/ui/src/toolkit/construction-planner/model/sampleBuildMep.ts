import type { BuildBox, BuildPart, BuildPartKind, BuildPartLogEntry } from '@mangotools/runtime';
import { BUILD_PART_STEPS } from '@mangotools/runtime';

export function makeBox(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
): BuildBox {
  return {
    x: Math.round(x),
    y: Math.round(y),
    z: Math.round(z),
    dx: Math.max(1, Math.round(dx)),
    dy: Math.max(1, Math.round(dy)),
    dz: Math.max(1, Math.round(dz)),
  };
}

export function isoOffsetDate(base: Date, offsetDays: number): string {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + offsetDays);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export interface PartSeed {
  id: string;
  mark: string;
  kind: BuildPartKind;
  level: number;
  roomIds: string[];
  boxes: BuildBox[];
  done: number;
  date: string;
  facts?: Record<string, string>;
  confirmed?: boolean;
  plannedFor?: string;
  lastLog?: { by?: string; note?: string; date?: string };
}

export function pushSeedPart(parts: BuildPart[], opts: PartSeed): void {
  const total = Math.min(opts.done, BUILD_PART_STEPS[opts.kind].length);
  const log: BuildPartLogEntry[] = [];
  for (let step = 0; step < total; step += 1) {
    const isLast = step === total - 1;
    log.push({
      id: `${opts.id}-s${step}`,
      step,
      date: isLast && opts.lastLog?.date ? opts.lastLog.date : opts.date,
      by: isLast ? opts.lastLog?.by : undefined,
      note: isLast ? opts.lastLog?.note : undefined,
    });
  }
  parts.push({
    id: opts.id,
    mark: opts.mark,
    kind: opts.kind,
    level: opts.level,
    roomIds: opts.roomIds,
    boxes: opts.boxes,
    confirmed: opts.confirmed ?? true,
    facts: opts.facts,
    plannedFor: opts.plannedFor,
    log,
  });
}

function addRoomElectrical(
  parts: BuildPart[],
  r: number,
  level: number,
  bounds: { x0: number; x1: number; y1: number; z: number },
  baseDate: Date,
): void {
  const { x0, x1, y1, z } = bounds;
  const cx = (x0 + x1) / 2;
  const cy = y1 - 2100;
  const e = 36;
  const sx = x0 + 30;
  const sy = y1 - 700;
  // The bathroom conduit is still to do, so the sample has work waiting.
  const done = level > 0 || r === 2 ? 0 : 1;
  const v = (x: number, y: number, a: number, b: number) =>
    makeBox(x - e / 2, y - e / 2, z + a, e, e, b - a);
  const hx = (xa: number, xb: number, y: number, h: number) =>
    makeBox(Math.min(xa, xb), y - e / 2, z + h, Math.abs(xb - xa), e, e);
  const hy = (ya: number, yb: number, x: number, h: number) =>
    makeBox(x - e / 2, Math.min(ya, yb), z + h, e, Math.abs(yb - ya), e);
  pushSeedPart(parts, {
    id: `L${r + 1}@${level}`,
    mark: `L${r + 1}`,
    kind: 'light-circuit',
    level,
    roomIds: [`r${r}`],
    boxes: [v(sx, sy, 1200, 2960), hx(sx, cx, sy, 2940), hy(sy, cy, cx, 2940)],
    done,
    date: isoOffsetDate(baseDate, -4),
    facts: { wire: '1.5 mm²', breaker: '6 A', note: 'Switch at 1200 mm (sample)' },
  });
  // No low socket beside the shower. The bathroom has a geyser on its own circuit instead.
  // Kitchen (r === 0) power socket sits above the counter at 1100 mm.
  const wet = r === 2;
  const kitchen = r === 0;
  const height = wet ? 1800 : kitchen ? 1100 : 300;
  pushSeedPart(parts, {
    id: `${wet ? 'G' : 'P'}${r + 1}@${level}`,
    mark: `${wet ? 'G' : 'P'}${r + 1}`,
    kind: 'power-circuit',
    level,
    roomIds: [`r${r}`],
    boxes: [
      v(sx, sy + 200, Math.min(height, 1200), Math.max(height, 1200)),
      hx(sx, x1 - 500, y1 - 30, height),
      hy(sy + 200, y1 - 30, sx, height),
    ],
    done,
    date: isoOffsetDate(baseDate, -5),
    facts: wet
      ? {
          name: 'Geyser',
          wire: '4 mm²',
          breaker: '20 A',
          note: '1800 mm high, away from water, on the 30 mA RCCB (sample)',
        }
      : { wire: '2.5 mm²', breaker: '16 A', note: `Socket at ${height} mm (sample)` },
  });
  if (r === 1 || r === 3) {
    pushSeedPart(parts, {
      id: `A${r + 1}@${level}`,
      mark: `A${r + 1}`,
      kind: 'ac-circuit',
      level,
      roomIds: [`r${r}`],
      boxes: [v(x1 - 30, cy, 2200, 2960), hy(cy, y1 - 30, x1 - 30, 2940)],
      done,
      date: isoOffsetDate(baseDate, -5),
      facts: { wire: '4 mm²', breaker: '20 A', note: '2200 mm high (sample)' },
    });
  }
}

function addRoomPlumbing(
  parts: BuildPart[],
  r: number,
  level: number,
  bounds: { x0: number; y0: number; z: number },
  baseDate: Date,
): void {
  if (r !== 0 && r !== 2) return;
  const { x0, y0, z } = bounds;
  const done = level > 0 ? 0 : r === 2 ? 1 : 2;
  const bx = x0 + 30;
  const v = (y: number, a: number, b: number) => makeBox(bx - 18, y - 18, z + a, 36, 36, b - a);
  const hy = (ya: number, yb: number, h: number) =>
    makeBox(bx - 18, ya - 18, z + h, 36, yb - ya, 36);
  const cwLog =
    level === 0 && r === 0
      ? { date: isoOffsetDate(baseDate, -3), by: 'मोहन', note: 'टेस्ट में लीकेज नहीं मिला' }
      : undefined;

  pushSeedPart(parts, {
    id: `CW${r + 1}@${level}`,
    mark: `CW${r + 1}`,
    kind: 'cold-water',
    level,
    roomIds: [`r${r}`],
    boxes: [v(y0 + 250, 0, 2900), hy(y0 + 250, y0 + 2200, 600)],
    done,
    date: isoOffsetDate(baseDate, -3),
    facts: { pipe: '20 mm', material: 'CPVC (sample)' },
    plannedFor: level === 0 && r === 2 ? isoOffsetDate(baseDate, 1) : undefined,
    lastLog: cwLog,
  });
  if (r === 2) {
    pushSeedPart(parts, {
      id: `HW3@${level}`,
      mark: 'HW3',
      kind: 'hot-water',
      level,
      roomIds: ['r2'],
      boxes: [hy(y0 + 400, y0 + 1500, 750), v(y0 + 400, 750, 2100)],
      done,
      date: isoOffsetDate(baseDate, -3),
      facts: { pipe: '20 mm', material: 'CPVC, geyser 25 L (sample)' },
    });
  }
  const pipeSize = r === 2 ? 110 : 75;
  pushSeedPart(parts, {
    id: `WW${r + 1}@${level}`,
    mark: `WW${r + 1}`,
    kind: r === 2 ? 'soil' : 'waste',
    level,
    roomIds: [`r${r}`],
    boxes: [
      makeBox(bx - 20, y0 + 80, z, pipeSize, pipeSize, 2950),
      makeBox(bx, y0 + 150, z + 40, 80, 2100, 75),
    ],
    done,
    date: isoOffsetDate(baseDate, -3),
    facts: { pipe: r === 2 ? '110 mm' : '75 mm', slope: '1:57', material: 'uPVC (sample)' },
  });
}

export function addRoomMep(
  parts: BuildPart[],
  r: number,
  level: number,
  bounds: { x0: number; x1: number; y0: number; y1: number; z: number },
  baseDate: Date,
): void {
  addRoomElectrical(parts, r, level, bounds, baseDate);
  addRoomPlumbing(parts, r, level, bounds, baseDate);
}
