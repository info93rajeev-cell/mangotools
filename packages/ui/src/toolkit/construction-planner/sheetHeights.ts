import type { BuildPart, ConstructionProject } from '@mangotools/runtime';
import {
  checkPositions,
  type Fields,
  type Layout,
  modelInput,
  type Placement,
} from './drawingPlacement.ts';

type Heights = NonNullable<ConstructionProject['sheetHeights']>;
export const keys = ['floorTopMm', 'storeyHeightMm', 'beamTopMm'] as const;
export const defaults = ['plinthMm', 'typicalMm', 'depthMm'] as const;
export function savedHeights(h?: Heights): Fields {
  if (!h) return {};
  const fields: Fields = {};
  for (const k of defaults) fields[k] = String(h[k]);
  for (const [level, values] of Object.entries(h.floors)) {
    for (const [k, v] of Object.entries(values)) fields[level + k] = String(v);
  }
  return fields;
}
export function storeHeights(fields: Fields): Heights {
  const floors: Heights['floors'] = {};
  for (let i = 0; i <= 60; i++) {
    for (const k of keys) {
      const value = fields[i + k];
      if (value !== undefined && value !== '') {
        floors[i] ??= {};
        floors[i][k] = Number(value);
      }
    }
  }
  return {
    plinthMm: Number(fields.plinthMm),
    typicalMm: Number(fields.typicalMm),
    depthMm: Number(fields.depthMm),
    floors,
  };
}
function sum(a: string, b: string) {
  if (!a || !b) return '';
  return String(Number(a) + Number(b));
}
export function floorFields(f: Fields, level: number): Fields {
  const foundationDepthMm = sum(f.plinthMm, f.depthMm);
  let top = '0';
  for (let n = 0; n <= level; n++) {
    const floorTopMm = f[`${n}floorTopMm`] ?? top;
    const storeyHeightMm = f[`${n}storeyHeightMm`] ?? f.typicalMm;
    top = sum(floorTopMm, storeyHeightMm);
    const beamTopMm = f[`${n}beamTopMm`] ?? top;
    if (n === level) return { floorTopMm, storeyHeightMm, beamTopMm, foundationDepthMm };
  }
  return { foundationDepthMm };
}
export async function placeFloors(
  p: ConstructionProject,
  parts: BuildPart[],
  grid: Layout,
  fields: Fields,
) {
  const all: Placement = { placed: [], unplaced: [], clashes: [] };
  for (const level of new Set(parts.map((part) => part.level))) {
    const batch = parts.filter((part) => part.level === level);
    const result = await checkPositions(
      modelInput(p, batch, level, grid, floorFields(fields, level)),
    );
    all.placed.push(...result.placed);
    all.unplaced.push(...result.unplaced);
    all.clashes.push(...result.clashes);
  }
  return all;
}
