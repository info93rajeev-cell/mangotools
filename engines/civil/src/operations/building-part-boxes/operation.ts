import { defineOperation, ok, warning } from '@mangotools/core';
import { add, compare } from '@mangotools/engine-numeric';
import { z } from 'zod';
import { addSupport, type Grid, locate, readGrid, type Supports } from './grid.ts';
import { beam, column, foundation, slab } from './place.ts';
import {
  type Box,
  type Input,
  input,
  type Member,
  type Output,
  output,
  type Part,
  type Reason,
  type Storey,
} from './schema.ts';

const identity = (m: Member | Part) => m.kind + '/' + m.mark.toUpperCase().replace(/[ -]/g, '');
interface Plan {
  grid?: Grid;
  supports: Supports;
  members: Map<string, Member | null>;
  levels: Map<number, Storey>;
  depth?: string;
  result: Output;
}
function place(part: Part, plan: Plan): Box | Reason {
  if (!part.confirmed) return 'not-confirmed';
  if (!['column', 'footing', 'beam', 'slab'].includes(part.kind)) return 'unsupported';
  if (!plan.grid) return 'grid';
  const p = locate(part.box, plan.grid);
  if (!p) return 'page-box';
  const m = plan.members.get(identity(part));
  if (!m) return m === null ? 'duplicate-mark' : 'member';
  if (m.kind === 'footing') return foundation(p, m, plan.depth);
  const floor = plan.levels.get(part.level);
  if (
    !floor ||
    compare(floor.beamTopMm, floor.floorTopMm) <= 0 ||
    compare(floor.beamTopMm, add(floor.floorTopMm, floor.storeyHeightMm)) > 0
  )
    return 'level';
  if (m.kind === 'column') return column(p, m, floor);
  if (m.kind === 'slab') return slab(p, m, floor);
  return beam(p, m, floor, part, plan.supports, plan.result.clashes);
}

function record(part: Part, plan: Plan, columnResult?: Box | Reason) {
  const { result } = plan;
  const box = columnResult ?? place(part, plan);
  if (typeof box === 'string') {
    result.unplaced.push({ id: part.id, reason: box });
    return;
  }

  result.working.push({
    ref: 'placed.' + result.placed.length + '.box',
    formulaKey: 'building.gridBox',
    variables: { kind: part.kind, level: String(part.level) },
    result: [box.x, box.y, box.z, box.dx, box.dy, box.dz].join(','),
  });
  result.placed.push({ id: part.id, box });
}

function calculate(data: Input) {
  const plan: Plan = {
    grid: readGrid(data.grid),
    supports: new Map(),
    members: new Map(),
    levels: new Map(data.levels.map((l) => [l.level, l])),
    depth: data.foundationDepthMm,
    result: { placed: [], unplaced: [], clashes: [], working: [] },
  };
  for (const m of data.members) {
    const key = identity(m);
    plan.members.set(key, plan.members.has(key) ? null : m);
  }
  for (const c of data.supports ?? []) addSupport(plan.supports, c.level, c.box);
  // Index columns first, then retain the drawing order in every returned list.
  const columns = new Map<string, Box | Reason>();
  for (const part of data.parts) {
    if (part.kind !== 'column') continue;
    const box = place(part, plan);
    columns.set(part.id, box);
    if (typeof box !== 'string') addSupport(plan.supports, part.level, box);
  }
  for (const part of data.parts) record(part, plan, columns.get(part.id));
  const codes = [
    'CIVIL_ESTIMATION_AID_ONLY',
    'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
    'CIVIL_LOCAL_PRACTICE_VARIES',
    'CIVIL_NOT_PROFESSIONAL_REPLACEMENT',
  ];
  return ok(
    plan.result,
    codes.map((code) => warning(code)),
  );
}
export const buildingPartBoxes = defineOperation({
  id: 'civil.building.part-boxes',
  major: 1,
  title: 'Place confirmed parts',
  summary: 'Place accepted marks on a confirmed grid and report distances that disagree.',
  input,
  params: z.strictObject({}),
  output,
  errors: [],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run: calculate,
});
