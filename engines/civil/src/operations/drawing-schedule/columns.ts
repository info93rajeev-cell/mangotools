import type { Column, Kind } from './schema.ts';

export const columns: Record<Kind, Column[]> = {
  footing: ['mark', 'count', 'length', 'width', 'depth', 'mesh'],
  column: ['mark', 'count', 'section', 'height', 'mainBars', 'ties'],
  beam: ['mark', 'count', 'section', 'length', 'top', 'bottom', 'stirrups'],
  slab: ['mark', 'count', 'plan', 'thickness', 'main', 'distribution'],
};
const headings: Record<string, Column> = {
  mark: 'mark',
  nos: 'count',
  'nos/floor': 'count',
  l: 'length',
  clearl: 'length',
  w: 'width',
  d: 'depth',
  barsbothways: 'mesh',
  bxd: 'section',
  height: 'height',
  mainbars: 'mainBars',
  ties: 'ties',
  top: 'top',
  bottom: 'bottom',
  stirrups: 'stirrups',
  lxw: 'plan',
  'lxw(c/c)': 'plan',
  t: 'thickness',
  main: 'main',
  'main(short)': 'main',
  dist: 'distribution',
  distribution: 'distribution',
};
export function heading(text: string) {
  const key = text.toLowerCase().replace(/[.\s]/g, '').replace('×', 'x');
  return Object.hasOwn(headings, key) ? headings[key] : undefined;
}

const keys: Record<Exclude<Column, 'mark'>, string[]> = {
  count: ['count'],
  length: ['lengthMm'],
  width: ['widthMm'],
  depth: ['depthMm'],
  mesh: ['bottomMeshXBarDiameterMm', 'bottomMeshXSpacingMm'],
  section: ['widthMm', 'depthMm'],
  height: ['heightMm'],
  mainBars: ['mainBarCount', 'mainBarDiameterMm'],
  ties: ['tieDiameterMm', 'tieSpacingMm'],
  top: ['topBarCount', 'topBarDiameterMm'],
  bottom: ['bottomBarCount', 'bottomBarDiameterMm'],
  stirrups: ['stirrupDiameterMm', 'stirrupSpacingMm'],
  plan: ['lengthMm', 'widthMm'],
  thickness: ['thicknessMm'],
  main: ['mainBarDiameterMm', 'mainBarSpacingMm'],
  distribution: ['distBarDiameterMm', 'distBarSpacingMm'],
};
const scalar = /^([1-9]\d{0,6})(?:\s*mm)?$/i;
const count = /^([1-9]\d{0,6})$/;
const pair = /^([1-9]\d{0,6})\s*[x×]\s*([1-9]\d{0,6})(?:\s*mm)?$/i;
const bars = /^([1-9]\d{0,6})\s*[-–]\s*(?:[Ø⌀]\s*)?([1-9]\d{0,6})(?:\s*dia)?$/i;
const pitch = /^(?:[Ø⌀]\s*)?([1-9]\d{0,6})\s*(?:dia\s*)?@\s*([1-9]\d{0,6})(?:\s*mm)?$/i;
function format(key: Column) {
  if (key === 'count') return count;
  if (key === 'plan' || key === 'section') return pair;
  if (key === 'mainBars' || key === 'bottom' || key === 'top') return bars;
  if (['mesh', 'ties', 'stirrups', 'main', 'distribution'].includes(key)) return pitch;
  return scalar;
}
export function parseValue(key: Column, text: string, values: Record<string, string>) {
  if (key === 'mark') return /^[a-z]{1,3}(?:[- ]?\d+)[a-z]?$/i.test(text);
  const match = format(key).exec(text);
  if (!match) return false;
  for (const [i, field] of keys[key].entries()) values[field] = match[i + 1];
  if (key === 'mesh') {
    values.bottomMeshYBarDiameterMm = match[1];
    values.bottomMeshYSpacingMm = match[2];
  }
  return true;
}
