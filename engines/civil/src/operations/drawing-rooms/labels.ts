import { add, compare, sub } from '@mangotools/engine-numeric';
import { centreStart, type Grid, locate, whole } from '../building-part-boxes/grid.ts';
import type { Item } from '../drawing-part-tags/schema.ts';
import type { Input, Plan, Room } from './schema.ts';

const pair = /^([1-9]\d{0,5})\s*[x×]\s*([1-9]\d{0,5})(?:\s*mm)?$/i;
const centre = (i: Item) => i.x + i.width / 2;
function lineCell(line: Item[], anchor: Item) {
  const found = line.filter((i) => Math.abs(centre(i) - centre(anchor)) < 0.012);
  return found.length === 1 ? found[0].text.trim() : '';
}
function schedule(data: Input, plan: Plan, header: Item) {
  const line = data.items.filter((i) => Math.abs(i.y - header.y) < header.height * 0.5);
  const nos = line.find((i) => /^nos\.?$/i.test(i.text.trim()) && i.x > header.x);
  const size = line.find(
    (i) => /^size\s*w\s*[x×]\s*h$/i.test(i.text.trim()) && i.x > (nos?.x ?? 1),
  );
  if (!nos || !size) return;
  const rows = data.items.filter(
    (i) =>
      i.y > header.y &&
      Math.abs(centre(i) - centre(header)) < 0.012 &&
      /^[DWV]\d+$/i.test(i.text.trim()),
  );
  const seen = new Set<string>();
  if (rows.length > 200 || !rows.length) {
    plan.issues.push('schedule');
    return;
  }
  for (const row of rows) {
    const mark = row.text.trim().toUpperCase();
    const cells = data.items.filter((i) => Math.abs(i.y - row.y) < row.height * 0.5);
    const count = lineCell(cells, nos),
      text = lineCell(cells, size),
      dims = pair.exec(text);
    if (
      !dims ||
      !/^([1-9]\d?|100)$/.test(count) ||
      seen.has(mark) ||
      plan.openings.length + Number(count) > 200
    ) {
      plan.issues.push('schedule');
      continue;
    }
    seen.add(mark);
    for (let n = 1; n <= Number(count); n++)
      plan.openings.push({ id: `${mark}-${n}`, mark, size: text, width: dims[1], height: dims[2] });
  }
}
export function readNotes(data: Input, plan: Plan) {
  const sizes = new Set<string>();
  const headers = data.items.filter((i) => /^mark$/i.test(i.text.trim()));
  if (headers.length === 1) schedule(data, plan, headers[0]);
  else if (headers.length) plan.issues.push('schedule');
  for (const cell of data.items) {
    const match = /^wall\s+(?:thickness|thk\.?)\s*[:=]?\s*([1-9]\d{0,5})\s*mm$/i.exec(
      cell.text.trim(),
    );
    if (match) sizes.add(match[1]);
  }
  if (sizes.size === 1) plan.writtenThickness = [...sizes][0];
  if (
    sizes.size > 1 ||
    (plan.writtenThickness && data.thickness && plan.writtenThickness !== data.thickness)
  )
    plan.issues.push('thickness');
}
function roomBox(r: Room, d: Input, width: string, height: string) {
  if (!d.thickness || !d.base || !d.height) {
    r.issue = 'details';
    return;
  }
  const t = d.thickness;
  if (compare(add(width, t), r.dx) !== 0 || compare(add(height, t), r.dy) !== 0) {
    r.issue = 'size';
    return;
  }
  const box = whole(
    add(centreStart(r.x, t), t),
    add(centreStart(r.y, t), t),
    d.base,
    width,
    height,
    d.height,
  );
  if (typeof box === 'string') r.issue = 'size';
  else r.box = box;
}
export function readRooms(data: Input, grid: Grid, plan: Plan) {
  const candidates = new Map<string, Item[]>();
  for (const item of data.items) {
    const at = locate(item, grid);
    if (!at?.xb || !at.yb) continue;
    const id = [at.xb[0], at.yb[0]].join(',');
    const list = candidates.get(id) ?? [];
    list.push(item);
    candidates.set(id, list);
  }
  for (const [id, items] of candidates) {
    const sizes = items.filter((i) => pair.test(i.text.trim()));
    if (!sizes.length) continue;
    const size = sizes[0],
      dims = pair.exec(size.text.trim());
    const names = items.filter(
      (i) =>
        /^[\p{L}][\p{L} +&/()-]{1,80}$/u.test(i.text.trim()) &&
        i.y < size.y &&
        size.y - i.y < 3 * size.height &&
        Math.abs(centre(i) - centre(size)) < size.width / 2,
    );
    const at = locate(size, grid);
    if (!dims || !at?.xb || !at.yb || !names.length) continue;
    const [x, x2] = at.xb,
      [y, y2] = at.yb;
    const room: Room = {
      id,
      name: names[0].text.trim(),
      size: size.text,
      x,
      y,
      dx: sub(x2, x),
      dy: sub(y2, y),
    };
    if (names.length !== 1 || sizes.length !== 1) room.issue = 'ambiguous';
    else roomBox(room, data, dims[1], dims[2]);
    plan.rooms.push(room);
  }
}
