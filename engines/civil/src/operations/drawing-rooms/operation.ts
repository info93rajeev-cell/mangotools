import { defineOperation, ok, warning } from '@mangotools/core';
import { z } from 'zod';
import { readGrid } from '../building-part-boxes/grid.ts';
import { readNotes, readRooms } from './labels.ts';
import { input, output, type Plan } from './schema.ts';
import { drawWalls } from './walls.ts';

export const drawingRooms = defineOperation({
  id: 'civil.drawing.rooms',
  major: 1,
  title: 'Review architectural plan rooms',
  summary: 'Match written room sizes to grid bays and cut confirmed openings in shared walls.',
  input,
  output,
  params: z.strictObject({}),
  errors: [],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run(data) {
    const plan: Plan = { rooms: [], walls: [], openings: [], issues: [], working: [] };
    const grid = readGrid(data.grid);
    readNotes(data, plan);
    if (grid) readRooms(data, grid, plan);
    else plan.issues.push('grid');
    drawWalls(data, plan);
    plan.issues = [...new Set(plan.issues)];
    plan.working = plan.rooms.map((r, i) => ({
      ref: `rooms.${i}`,
      formulaKey: 'drawing.roomBay',
      variables: { dx: r.dx, dy: r.dy, thickness: data.thickness ?? '' },
      result: r.issue ?? 'review',
    }));
    const codes = [
      'CIVIL_ESTIMATION_AID_ONLY',
      'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
      'CIVIL_LOCAL_PRACTICE_VARIES',
      'CIVIL_NOT_PROFESSIONAL_REPLACEMENT',
    ];
    if (!data.items.some((i) => i.text.trim())) codes.unshift('CIVIL_NO_TEXT');
    return ok(
      plan,
      codes.map((c) => warning(c)),
    );
  },
});
