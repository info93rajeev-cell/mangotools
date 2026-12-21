import {
  computeBeamRebar,
  computeColumnRebar,
  computeFootingRebar,
  computeSlabRebar,
} from '../construction-planner/rebar-member-compute.ts';
import type { CalculatedBarScheduleItem } from '../construction-planner/types.ts';
import { dowelRow, hanger } from './ends.ts';
import { applyLaps } from './laps.ts';
import type { Bar, Member } from './schema.ts';
import { slabAxes } from './validation.ts';

// Reuse unchanged member calculations. v1's slab routine runs main bars across its width.
function standardRows(m: Member): [CalculatedBarScheduleItem[], string[]] {
  switch (m.memberType) {
    case 'footing':
      return [computeFootingRebar(m), ['bottomMeshX', 'bottomMeshY']];
    case 'column':
      return [computeColumnRebar(m), ['main', 'ties']];
    case 'beam':
      return [computeBeamRebar(m), ['top', 'bottom', 'stirrups']];
    case 'slab': {
      const { main, dist } = slabAxes(m);
      return [computeSlabRebar({ ...m, widthMm: main, lengthMm: dist }), ['main', 'distribution']];
    }
  }
}

export function schedule(m: Member): Bar[] {
  const [rows, groups] = standardRows(m);
  const result: Bar[] = rows.map((row, i) => ({ ...row, group: groups[i] }));
  if (m.memberType === 'beam') result[0] = hanger(m, result[0]);
  if (m.memberType === 'column' && m.dowels) result.push(dowelRow(m, m.dowels, result[0]));
  return result.map((row) => applyLaps(m, row));
}
