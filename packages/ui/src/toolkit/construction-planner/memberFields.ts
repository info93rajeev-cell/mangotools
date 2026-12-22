import { memberStrings as t } from './memberStrings.ts';
import type { MemberType } from './types.ts';
export type MemberFieldKey = keyof typeof t;
export interface MemberField {
  key: MemberFieldKey;
  kind: 'number' | 'text' | 'angle';
  optional?: boolean;
}
const fields = (keys: MemberFieldKey[]): MemberField[] =>
  keys.map((key) => ({ key, kind: key.endsWith('Angle') ? 'angle' : 'number' }));
export const COMMON_FIELDS: MemberField[] = [
  { key: 'count', kind: 'number' },
  { key: 'concreteGrade', kind: 'text' },
  { key: 'steelGrade', kind: 'text' },
  { key: 'clearCoverMm', kind: 'number' },
];
export const MEMBER_FIELDS: Record<MemberType, MemberField[]> = {
  footing: fields([
    'lengthMm',
    'widthMm',
    'depthMm',
    'bottomMeshXBarDiameterMm',
    'bottomMeshXSpacingMm',
    'bottomMeshYBarDiameterMm',
    'bottomMeshYSpacingMm',
  ]),
  column: fields([
    'widthMm',
    'depthMm',
    'heightMm',
    'mainBarDiameterMm',
    'mainBarCount',
    'tieDiameterMm',
    'tieSpacingMm',
    'tieHookAngle',
  ]),
  beam: fields([
    'lengthMm',
    'widthMm',
    'depthMm',
    'topBarDiameterMm',
    'topBarCount',
    'bottomBarDiameterMm',
    'bottomBarCount',
    'stirrupDiameterMm',
    'stirrupSpacingMm',
    'stirrupHookAngle',
  ]),
  slab: fields([
    'lengthMm',
    'widthMm',
    'thicknessMm',
    'mainBarDiameterMm',
    'mainBarSpacingMm',
    'distBarDiameterMm',
    'distBarSpacingMm',
  ]),
};
const extras: Record<MemberType, MemberFieldKey[]> = {
  footing: ['bendLegHeightMm'],
  column: ['mainBarLapOrEndExtensionMm'],
  beam: ['topBarEndHookLengthMm', 'bottomBarEndHookLengthMm'],
  slab: ['mainBarEndBendLegMm', 'distBarEndBendLegMm'],
};
export function memberFields(type: MemberType, method: string): MemberField[] {
  const base = [...COMMON_FIELDS, ...MEMBER_FIELDS[type]];
  if (method === 'is2502-method-a') return base.filter((f) => f.kind !== 'angle');
  if (type === 'beam' || type === 'column')
    base.push({ key: 'seismicHookLengthMm', kind: 'number', optional: true });
  if (method !== 'site-practice-method-b') return base;
  const optional = extras[type].map(
    (key): MemberField => ({ key, kind: 'number', optional: true }),
  );
  if (type === 'beam' || type === 'column')
    optional.push({ key: 'methodBStirrupHookMm', kind: 'number' });
  return [...base, ...optional];
}
export const memberFieldLabel = (key: MemberFieldKey): string => t[key];
