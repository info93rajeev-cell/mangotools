import { add, compare, mul, sub } from '@mangotools/engine-numeric';
import { recut } from './ends.ts';
import type { Bar, Member } from './schema.ts';
import { clear, mm, slabAxes } from './validation.ts';

// Recover the unrounded base from the confirmed dimensions for legacy groups.
// A rounded specified length must never be used as input to another cutting calculation.
function linkCut(m: Extract<Member, { memberType: 'beam' | 'column' }>, row: Bar) {
  const width = clear(m, m.widthMm);
  const depth = clear(m, m.depthMm);
  const d = row.diameterMm;
  if (m.cuttingMethod.value === 'is2502-method-a') {
    // IS 2502:1963 Table VIII A, inside dimensions as in the existing planner.
    const inside = sub(add(width, depth), mul('4', d));
    return add(mul('2', inside), mul('24', d));
  }
  const angle = m.memberType === 'beam' ? m.stirrupHookAngle : m.tieHookAngle;
  const perimeter = mul('2', add(width, depth));
  const hook = row.shapeDetails.dimensionsMm.hook;
  return sub(add(perimeter, mul('2', hook)), mul(angle.value === 135 ? '12' : '10', d));
}

function span(m: Member, group: string) {
  switch (m.memberType) {
    case 'column':
      return mm(m.heightMm);
    case 'beam':
      return clear(m, m.lengthMm);
    case 'footing':
      return clear(m, group === 'bottomMeshX' ? m.lengthMm : m.widthMm);
    case 'slab': {
      const axes = slabAxes(m);
      return clear(m, group === 'main' ? axes.main : axes.dist);
    }
  }
}

function baseCut(m: Member, row: Bar) {
  if (row.endCondition) return row.calculatedCuttingLengthMm;
  if (
    (m.memberType === 'column' || m.memberType === 'beam') &&
    row.shapeDetails.shapeType === 'closed-tie'
  ) {
    return linkCut(m, row);
  }
  const straight = span(m, row.group);
  const dims = row.shapeDetails.dimensionsMm;
  if (m.cuttingMethod.value === 'is2502-method-a') {
    // IS 2502:1963 Table III D/E, preserving Table II's standard B.
    return add(straight, mul(m.memberType === 'column' ? '1' : '2', dims.bendAllowanceB));
  }
  if (m.memberType === 'column') return straight;
  return sub(add(straight, mul('2', dims.leg)), mul('4', row.diameterMm));
}

export function applyLaps(m: Member, row: Bar): Bar {
  const input = m.laps?.[row.group];
  if (!input) return row;
  const count = String(input.count.value);
  const lengthMm = mm(input.lengthMm);
  const addedLengthPerBarMm = mul(count, lengthMm);
  const baseCalculatedCutMm = baseCut(m, row);
  // Never let a positive lap conceal invalid base geometry.
  if (compare(baseCalculatedCutMm, '0') <= 0)
    return { ...row, calculatedCuttingLengthMm: baseCalculatedCutMm };
  const updated = recut(
    row,
    add(baseCalculatedCutMm, addedLengthPerBarMm),
    m.cuttingMethod.value === 'is2502-method-a',
  );
  const totalLengthM = mul(mul(addedLengthPerBarMm, row.totalBarCount), '0.001');
  const totalWeightKg = mul(totalLengthM, row.unitWeightKgPerM);
  const specifiedWeightChangeKg = sub(updated.totalWeightKg, row.totalWeightKg);
  return {
    ...updated,
    lap: {
      count,
      lengthMm,
      addedLengthPerBarMm,
      baseCalculatedCutMm,
      totalLengthM,
      totalWeightKg,
      specifiedWeightChangeKg,
    },
  };
}
