import { err, type OpWarning, ok, warning } from '@mangotools/core';
import { compare, mul, sub } from '@mangotools/engine-numeric';
import { IS_1786_NOMINAL_WEIGHTS_KG_PER_M } from '../../lib/rebar-weight.ts';
import type { Member } from './schema.ts';

type Measure = { value: number };
export const mm = (v: Measure) => String(v.value);
export function clear(member: Member, dimension: Measure) {
  return sub(mm(dimension), mul('2', mm(member.clearCoverMm)));
}

export function slabAxes(m: Extract<Member, { memberType: 'slab' }>) {
  return m.mainBarsRunAlong === 'length'
    ? { main: m.lengthMm, dist: m.widthMm }
    : { main: m.widthMm, dist: m.lengthMm };
}

function spacing(m: Member): [string, Measure, Measure][] {
  switch (m.memberType) {
    case 'footing':
      return [
        ['bottomMeshXSpacingMm', m.bottomMeshXSpacingMm, m.widthMm],
        ['bottomMeshYSpacingMm', m.bottomMeshYSpacingMm, m.lengthMm],
      ];
    case 'column':
      return [['tieSpacingMm', m.tieSpacingMm, m.heightMm]];
    case 'beam':
      return [['stirrupSpacingMm', m.stirrupSpacingMm, m.lengthMm]];
    case 'slab': {
      const { main, dist } = slabAxes(m);
      return [
        ['mainBarSpacingMm', m.mainBarSpacingMm, dist],
        ['distBarSpacingMm', m.distBarSpacingMm, main],
      ];
    }
  }
}

function standardEnds(m: Member, path: string) {
  const legs = [
    'bendLegHeightMm',
    'mainBarLapOrEndExtensionMm',
    'topBarEndHookLengthMm',
    'bottomBarEndHookLengthMm',
    'mainBarEndBendLegMm',
    'distBarEndBendLegMm',
  ];
  for (const [key, field] of Object.entries(m)) {
    if (!field || typeof field !== 'object' || !('value' in field)) continue;
    if (legs.includes(key) && compare(String(field.value), '0') > 0)
      return err('CIVIL_UNSUPPORTED_METHOD_A', { path: `${path}.${key}.value` });
  }

  return ok(true);
}
function checkMethod(m: Member, path: string) {
  if (m.cuttingMethod.value === 'is2502-method-a') {
    if (!m.is2502KFactor)
      return err('CIVIL_MISSING_IS2502_K_FACTOR', { path: `${path}.is2502KFactor` });
    return standardEnds(m, path);
  } else if (m.memberType === 'column' || m.memberType === 'beam') {
    if (!m.methodBStirrupHookMm)
      return err('CIVIL_MISSING_INPUT', { path: `${path}.methodBStirrupHookMm` });
    if (compare(mm(m.methodBStirrupHookMm), '0') <= 0)
      return err('CIVIL_NOT_POSITIVE', { path: `${path}.methodBStirrupHookMm.value` });
  }
  return ok(true);
}

function checkGeometry(m: Member, path: string) {
  for (const [key, field] of Object.entries(m)) {
    if (!field || typeof field !== 'object' || !('value' in field)) continue;
    const value = String(field.value);
    if (/diameterMm$/i.test(key) && !Object.hasOwn(IS_1786_NOMINAL_WEIGHTS_KG_PER_M, value)) {
      return err('CIVIL_BAR_DIAMETER', { path: `${path}.${key}.value` });
    }
    if (
      ['widthMm', 'heightMm', 'lengthMm', 'depthMm', 'thicknessMm'].includes(key) &&
      compare(value, mul(mm(m.clearCoverMm), '2')) <= 0
    ) {
      return err('CIVIL_COVER_TOO_LARGE', { path: `${path}.clearCoverMm.value` });
    }
  }
  return ok(true);
}

function checkEnds(m: Member, path: string) {
  if (m.memberType === 'beam') {
    const leg = m.topBarEndHookLengthMm;
    if (m.hangerEnds !== 'straight' && !leg)
      return err('CIVIL_MISSING_INPUT', { path: `${path}.topBarEndHookLengthMm` });
    if (leg && (m.hangerEnds === 'straight') !== (compare(mm(leg), '0') === 0))
      return err('CIVIL_LEG_MISMATCH', { path: `${path}.topBarEndHookLengthMm.value` });
  }
  if (m.memberType !== 'column' || !m.dowels) return ok(true);
  const d = m.dowels;
  const key = `${path}.dowels.`;
  if (!Object.hasOwn(IS_1786_NOMINAL_WEIGHTS_KG_PER_M, mm(d.diameterMm)))
    return err('CIVIL_BAR_DIAMETER', { path: `${key}diameterMm.value` });
  if ((d.bend === 'straight') !== (compare(mm(d.legMm), '0') === 0))
    return err('CIVIL_LEG_MISMATCH', { path: `${key}legMm.value` });
  if (m.cuttingMethod.value === 'is2502-method-a' && d.bend === 'u')
    return err('CIVIL_UNSUPPORTED_METHOD_A', { path: `${key}bend` });
  return ok(true);
}

const allowedGroups = {
  footing: ['bottomMeshX', 'bottomMeshY'],
  column: ['main', 'ties', 'dowels'],
  beam: ['top', 'bottom', 'stirrups'],
  slab: ['main', 'distribution'],
};
function checkLaps(m: Member, path: string) {
  for (const key of Object.keys(m.laps ?? {})) {
    const missing = key === 'dowels' && m.memberType === 'column' && !m.dowels;
    if (missing || !allowedGroups[m.memberType].includes(key))
      return err('CIVIL_UNKNOWN_BAR_GROUP', { path: `${path}.laps.${key}` });
  }
  if (m.memberType === 'column' && m.laps?.main && m.mainBarLapOrEndExtensionMm) {
    if (compare(mm(m.mainBarLapOrEndExtensionMm), '0') > 0)
      return err('CIVIL_AMBIGUOUS_LAP', { path: `${path}.mainBarLapOrEndExtensionMm.value` });
  }
  return ok(true);
}

export function validate(members: Member[]) {
  const warnings: OpWarning[] = [];
  if (!members.length) return err('CIVIL_NO_MEMBERS_ENTERED', { path: 'members' });
  for (const [i, m] of members.entries()) {
    const path = `members.${i}`;
    const laps = checkLaps(m, path);
    if (!laps.ok) return laps;
    const geometry = checkGeometry(m, path);
    if (!geometry.ok) return geometry;
    const ends = checkEnds(m, path);
    if (!ends.ok) return ends;
    const method = checkMethod(m, path);
    if (!method.ok) return method;
    for (const [field, s, axis] of spacing(m)) {
      if (compare(mm(s), clear(m, axis)) > 0)
        warnings.push(warning('CIVIL_SPACING_EXCEEDS_CLEAR', { path: `${path}.${field}.value` }));
    }
  }
  return ok(true, warnings);
}
