import type { Item } from '../drawing-part-tags/schema.ts';
import { columns, heading, parseValue } from './columns.ts';
import type { Cell, Column, Kind, Row } from './schema.ts';

const x = (i: Item) => i.x + i.width / 2;
const y = (i: Item) => i.y + i.height / 2;
function lines(items: Item[]) {
  const sorted = items
    .filter((i) => i.width && i.height && i.text.trim())
    .sort((a, b) => y(a) - y(b));
  const rows: Item[][] = [];
  for (const item of sorted) {
    const last = rows.at(-1);
    if (last && Math.abs(y(item) - y(last[0])) <= Math.min(last[0].height, item.height) * 0.48)
      last.push(item);
    else rows.push([item]);
  }
  return rows.map((r) => r.sort((a, b) => a.x - b.x));
}
interface Header {
  mark: Item;
  kind: Kind;
  scope: Row['scope'];
  positions: Map<Column, Item>;
}
function identify(keys: Map<Column, Item>): Kind | undefined {
  if (keys.has('mesh') || (keys.has('width') && keys.has('depth'))) return 'footing';
  if (keys.has('height') || keys.has('ties')) return 'column';
  if (keys.has('stirrups') || (keys.has('top') && keys.has('bottom'))) return 'beam';
  if (keys.has('plan') || (keys.has('thickness') && keys.has('distribution'))) return 'slab';
}
function header(line: Item[], i: number, title: Item[]): Header | undefined {
  const mark = line[i];
  const positions = new Map<Column, Item>();
  for (const cell of line.slice(i)) {
    const key = heading(cell.text);
    if (!key || positions.has(key)) break;
    positions.set(key, cell);
  }
  const kind = identify(positions);
  if (!kind || positions.size < 3) return;
  const titleCell = title.find(
    (c) =>
      Math.abs(c.x - mark.x) < 0.04 &&
      y(mark) - y(c) < mark.height * 4 &&
      c.text.toLowerCase().includes(kind),
  );
  const words = [titleCell?.text, positions.get('count')?.text].join(' ');
  const scope = /per floor|\/floor/i.test(words)
    ? 'per-floor'
    : /this floor/i.test(words)
      ? 'this-floor'
      : 'printed';
  return { kind, positions, mark, scope };
}

function cellsOnLine(h: Header, line: Item[]) {
  const entries = [...h.positions];
  const cells = new Map<Column, Item[]>();
  for (const item of line) {
    const [key, anchor] = entries.reduce((a, b) =>
      Math.abs(x(b[1]) - x(item)) < Math.abs(x(a[1]) - x(item)) ? b : a,
    );
    const gap = Math.min(
      ...entries.filter(([k]) => key !== k).map(([, other]) => Math.abs(x(other) - x(anchor))),
    );
    if (Math.abs(x(item) - x(anchor)) > gap * 0.47) continue;
    const list = cells.get(key) ?? [];
    list.push(item);
    cells.set(key, list);
  }
  return cells;
}
function readCell(
  key: Column,
  items: Item[] | undefined,
  hasHeading: boolean,
  values: Row['values'],
): Cell {
  if (items?.length !== 1)
    return {
      column: key,
      text: null,
      box: null,
      missing: !hasHeading ? 'heading' : items ? 'ambiguous' : 'blank',
    };
  const { text, ...box } = items[0];
  return {
    column: key,
    text,
    box,
    missing: parseValue(key, text.trim(), values) ? null : 'unreadable',
  };
}
function table(rows: Item[][], start: number, h: Header) {
  const result: Row[] = [];
  let previous = h.mark;
  for (let i = start + 1; i < rows.length; i++) {
    const line = rows[i];
    if (y(line[0]) - y(previous) > 3.3 * previous.height) break;
    const items = cellsOnLine(h, line);
    const row = readRow(h, items);
    if (row === 'stop') break;
    if (!row) continue;
    result.push(row);
    previous = items.get('mark')?.[0] ?? line[0];
  }
  return result;
}

function conflicts(rows: Row[]) {
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    if (!r.mark) continue;
    const id = r.mark.toUpperCase().replace(/[- ]/g, '');
    const list = groups.get(id) ?? [];
    list.push(r);
    groups.set(id, list);
  }
  for (const group of groups.values()) {
    const fields = ['heightMm', 'widthMm', 'depthMm', 'lengthMm', 'thicknessMm'];
    const changed = fields.some(
      (f) => new Set(group.map((r) => r.values[f]).filter(Boolean)).size > 1,
    );
    if (changed || new Set(group.map((r) => r.kind)).size > 1)
      for (const r of group) r.conflict = true;
  }
}
export function readTables(items: Item[]) {
  const rows = lines(items);
  const result: Row[] = [];
  for (const [index, line] of rows.entries()) {
    for (const [i, cell] of line.entries()) {
      if (heading(cell.text) !== 'mark') continue;
      const h = header(line, i, rows[index - 1] ?? []);
      if (h) result.push(...table(rows, index, h));
    }
  }
  conflicts(result);
  return result;
}
function readRow(h: Header, items: Map<Column, Item[]>): Row | 'stop' | undefined {
  const first = items.get('mark')?.[0];
  if (first && heading(first.text) === 'mark') return 'stop';
  if (!first && items.size < 2) return;
  if (first && items.size === 1 && !/^[a-z]{1,3}[- ]?\d/i.test(first.text)) return 'stop';
  const values: Row['values'] = {};
  const cells = columns[h.kind].map((k) => readCell(k, items.get(k), h.positions.has(k), values));
  if (cells[0].missing && Object.keys(values).length < 2) return 'stop';
  const mark = cells[0].missing ? null : (cells[0].text?.trim() ?? null);
  return {
    kind: h.kind,
    mark,
    scope: h.scope,
    cells,
    values: memberOrder(values),
    conflict: false,
  };
}
// Keep the same stable field order as the planner member records.
function memberOrder(values: Row['values']) {
  const first = [
    'count',
    'lengthMm',
    'widthMm',
    'depthMm',
    'heightMm',
    'thicknessMm',
    'bottomMeshXBarDiameterMm',
    'bottomMeshYBarDiameterMm',
    'mainBarDiameterMm',
    'mainBarCount',
    'topBarDiameterMm',
    'topBarCount',
    'bottomBarDiameterMm',
    'bottomBarCount',
  ];
  const ordered: Row['values'] = {};
  for (const k of first) if (values[k]) ordered[k] = values[k];
  return { ...ordered, ...values };
}
