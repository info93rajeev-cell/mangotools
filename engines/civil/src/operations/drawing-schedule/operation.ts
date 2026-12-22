import { defineOperation, ok, warning } from '@mangotools/core';
import { z } from 'zod';
import { scheduleInput, scheduleOutput } from './schema.ts';
import { readTables } from './tables.ts';
export const drawingSchedule = defineOperation({
  id: 'civil.drawing.schedule',
  major: 1,
  title: 'Read drawing schedules',
  summary: 'Read printed cells for review. Missing and conflicting dimensions stay unresolved.',
  input: scheduleInput,
  params: z.strictObject({}),
  output: scheduleOutput,
  errors: [],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run({ items }) {
    const rows = readTables(items);
    const working = rows.map((row, i) => ({
      ref: `rows.${i}`,
      formulaKey: 'drawing.readSchedule',
      variables: { kind: row.kind, missing: String(row.cells.filter((c) => c.missing).length) },
      result: row.conflict ? 'conflict' : 'review',
    }));
    const codes = [
      'CIVIL_ESTIMATION_AID_ONLY',
      'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
      'CIVIL_LOCAL_PRACTICE_VARIES',
      'CIVIL_NOT_PROFESSIONAL_REPLACEMENT',
    ];
    if (!items.some((i) => i.text.trim())) codes.unshift('CIVIL_NO_TEXT');
    return ok(
      { rows, working },
      codes.map((c) => warning(c)),
    );
  },
});
