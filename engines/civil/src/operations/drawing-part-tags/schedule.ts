import type { Item } from './schema.ts';

type Row = { mark: Item; number: Item };
const middle = (i: Item) => i.y + i.height / 2;

// Read left to right within a line. A nearby number alone is not a schedule.
function pairCells(line: Item[], rows: Row[]) {
  line.sort((a, b) => a.x - b.x);
  for (const [i, mark] of line.entries()) {
    const number = line[i + 1];
    if (!number || !/^\d/.test(number.text.trim())) continue;
    const gap = number.x - mark.x - mark.width;
    if (gap >= -0.001 && gap <= 0.1) rows.push({ mark, number });
  }
}

function columnMatches(a: Row, b: Row) {
  const height = Math.max(a.mark.height, b.mark.height);
  return (
    a.mark.text.trim().toUpperCase() !== b.mark.text.trim().toUpperCase() &&
    Math.abs(middle(b.mark) - middle(a.mark)) <= Math.min(0.1, 5 * height) &&
    Math.abs(a.mark.x - b.mark.x) <= 0.012 &&
    Math.abs(a.number.x - b.number.x) <= 0.02
  );
}

export function scheduleRows(items: Item[], marks: Set<Item>) {
  const cells = items
    .filter((i) => marks.has(i) || /^\s*\d/.test(i.text))
    .sort((a, b) => middle(a) - middle(b));
  const rows: Row[] = [];
  let line: Item[] = [];
  for (const cell of cells) {
    const first = line[0];
    if (first && middle(cell) - middle(first) > 0.55 * Math.max(first.height, cell.height)) {
      pairCells(line, rows);
      line = [];
    }
    line.push(cell);
  }
  pairCells(line, rows);
  const found = new Set<Item>();
  const columns = new Map<number, Row>();
  for (const row of rows) {
    if (!marks.has(row.mark)) continue;
    const key = Math.floor(row.mark.x / 0.012);
    for (const k of [key - 1, key, key + 1]) {
      const previous = columns.get(k);
      if (previous && columnMatches(previous, row)) {
        found.add(previous.mark);
        found.add(row.mark);
      }
    }
    columns.set(key, row);
  }
  return found;
}
