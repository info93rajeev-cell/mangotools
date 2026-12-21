import { add, compare, div, mul, round, sub } from '@mangotools/engine-numeric';
import { rebarTotalTonnes, rebarUnitWeightKgPerM } from '../../lib/rebar-weight.ts';
import type { Bar, Member } from './schema.ts';
import { clear, mm } from './validation.ts';

// IS 2502:1963 cl. 5.1.1. Round the full calculated cut, never a component.
export function specified(raw: string, isA: boolean) {
  if (!isA) return raw;
  const nearest = mul(round(div(raw, '25'), 0), '25');
  return compare(nearest, raw) < 0 ? add(nearest, '25') : nearest;
}

export function recut(row: Bar, raw: string, isA: boolean): Bar {
  const singleBarCuttingLengthMm = specified(raw, isA);
  const singleBarCuttingLengthM = mul(singleBarCuttingLengthMm, '0.001');
  const totalLengthM = mul(singleBarCuttingLengthM, row.totalBarCount);
  const totalWeightKg = mul(totalLengthM, row.unitWeightKgPerM);
  return {
    ...row,
    calculatedCuttingLengthMm: raw,
    singleBarCuttingLengthMm,
    singleBarCuttingLengthM,
    totalLengthM,
    totalWeightKg,
    totalWeightTonnes: rebarTotalTonnes(totalWeightKg),
  };
}

// Site-practice Method B only: measured out-to-out legs, 2d per right angle or 4d per return.
function siteCut(span: string, leg: string, d: string, returns: boolean, ends: string) {
  const deduction = mul(returns ? '4' : '2', d);
  return add(span, mul(ends, sub(leg, deduction)));
}

export function hanger(m: Extract<Member, { memberType: 'beam' }>, row: Bar): Bar {
  const span = clear(m, m.lengthMm);
  const leg = String(m.topBarEndHookLengthMm?.value ?? 0);
  const endCondition = m.hangerEnds;
  const isA = m.cuttingMethod.value === 'is2502-method-a';
  // Straight: IS 2502:1963 Table III A. Custom two-ended Method A legs fail validation.
  const straight = endCondition === 'straight';
  const raw = straight ? span : siteCut(span, leg, row.diameterMm, endCondition === 'u-both', '2');
  const shapeType = straight ? 'straight' : 'u-shape';
  return recut(
    { ...row, endCondition, shapeDetails: { shapeType, dimensionsMm: { span, leg } } },
    raw,
    isA,
  );
}

type Column = Extract<Member, { memberType: 'column' }>;
type Dowels = NonNullable<Column['dowels']>;

function dowelCut(m: Column, dowels: Dowels) {
  const span = mm(dowels.lengthMm);
  const leg = mm(dowels.legMm);
  const d = mm(dowels.diameterMm);
  const dimensionsMm: Record<string, string> = { span, leg };
  // Table III A for straight bars.
  if (dowels.bend === 'straight') return { raw: span, dimensionsMm };
  if (m.cuttingMethod.value === 'site-practice-method-b') {
    return { raw: siteCut(span, leg, d, dowels.bend === 'u', '1'), dimensionsMm };
  }
  // IS 2502:1963 Table V A, Fig. 1B. One measured right angle, outside dimensions.
  // Validation requires an explicit k and rejects all other measured Method A dowel bends.
  const radius = mul(String(m.is2502KFactor?.value), d);
  dimensionsMm.internalRadius = radius;
  return { raw: sub(sub(add(span, leg), mul('0.5', radius)), d), dimensionsMm };
}

export function dowelRow(m: Column, dowels: Dowels, main: Bar): Bar {
  const { raw, dimensionsMm } = dowelCut(m, dowels);
  const diameterMm = mm(dowels.diameterMm);
  const barsPerMember = String(dowels.count.value);
  const shapeType = ({ straight: 'straight', l: 'l-shape', u: 'u-shape' } as const)[dowels.bend];
  const row: Bar = {
    ...main,
    group: 'dowels',
    barMark: `${m.label}-D1`,
    description: 'Column dowels',
    diameterMm,
    barsPerMember,
    totalBarCount: mul(barsPerMember, String(m.count.value)),
    unitWeightKgPerM: rebarUnitWeightKgPerM(diameterMm),
    endCondition: dowels.bend,
    shapeDetails: { shapeType, dimensionsMm },
  };
  return recut(row, raw, m.cuttingMethod.value === 'is2502-method-a');
}
