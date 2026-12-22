import { mul, parseDecimal } from '@mangotools/engine-numeric';
import type { Point } from './schema.ts';

type Pair = [number, string];
export type Row = { kind: string; values: Pair[] };
export function scalar(s?: string) {
  if (!s || s.length > 36) return;
  const [raw, power] = s.toUpperCase().split('E');
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d{1,2})?$/i.test(s)) return;
  const p = parseDecimal(raw.replace(/^\+/, ''));
  if (!p.ok || Math.abs(Number(power ?? 0)) > 12) return;
  return power ? mul(p.value, `1e${power}`) : p.value;
}
export function value(row: Row, code: number) {
  return row.values.find((v) => v[0] === code)?.[1];
}
export function position(row: Row, code = 10): Point | undefined {
  const x = scalar(value(row, code)),
    y = scalar(value(row, code + 10));
  if (x && y) return { x, y };
}
export function records(text: string) {
  if (text.length > 8 * 1024 * 1024) return 'CIVIL_DXF_LIMIT';
  if (/^AC10\d{2}/.test(text)) return 'CIVIL_DWG_SAVE_AS_ASCII_DXF';
  if (text.startsWith('AutoCAD Binary DXF') || text.includes('\0'))
    return 'CIVIL_BINARY_SAVE_AS_ASCII_DXF';
  const lines = text.trimEnd().split(/\r\n?|\n/, 600001);
  if (lines.length > 600000) return 'CIVIL_DXF_LIMIT';
  const rows: Row[] = [];
  for (let i = 0; i < lines.length; i += 2) {
    const key = lines[i].trim(),
      v = lines[i + 1]?.trim();
    if (!/^\d{1,4}$/.test(key) || v === undefined) return 'CIVIL_DXF_INVALID';
    const code = Number(key);
    if (code === 0 || code === 9) rows.push({ kind: v.toUpperCase(), values: [] });
    else if (code !== 999) rows.at(-1)?.values.push([code, v]);
  }
  return rows.at(-1)?.kind === 'EOF' ? rows : 'CIVIL_DXF_INVALID';
}
export type Block = { base: Point; rows: Row[] };
const origin = { x: '0', y: '0' };
export function sections(rows: Row[]) {
  const blocks = new Map<string, Block>(),
    layers = new Set<string>(),
    model: Row[] = [];
  let section = '',
    block: Block | undefined;
  const header = new Map<string, Row>();
  function handleBlock(row: Row, name: string) {
    if (row.kind === 'BLOCK') {
      block = { base: position(row) ?? origin, rows: [] };
      blocks.set(name.toUpperCase(), block);
    } else if (row.kind === 'ENDBLK') block = undefined;
    else block?.rows.push(row);
  }
  function handle(row: Row) {
    const name = value(row, 2) ?? '';
    if (row.kind === 'SECTION') section = name.toUpperCase();
    else if (row.kind === 'ENDSEC') section = '';
    else if (section === 'HEADER') header.set(row.kind, row);
    else if (section === 'BLOCKS') handleBlock(row, name);
    else if (section === 'TABLES' && row.kind === 'LAYER') layers.add(name);
    else if (section === 'ENTITIES' && value(row, 67) !== '1') model.push(row);
  }
  rows.forEach(handle);
  const field = (name: string) => header.get(name) ?? { kind: '', values: [] };
  const min = position(field('$EXTMIN')),
    max = position(field('$EXTMAX')),
    units = value(field('$INSUNITS'), 70);
  return {
    blocks,
    layers,
    model,
    extents: min && max ? { min, max } : null,
    insUnits: units && /^\d{1,3}$/.test(units) ? Number(units) : null,
  };
}
