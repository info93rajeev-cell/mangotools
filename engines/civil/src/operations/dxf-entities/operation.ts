import { defineOperation, err, ok, warning } from '@mangotools/core';
import { z } from 'zod';
import { readDxf } from './reader.ts';
import { output } from './schema.ts';
export const dxfEntities = defineOperation({
  id: 'civil.drawing.dxf-entities',
  major: 1,
  title: 'Read ASCII DXF',
  summary: 'Read model space for review. Verify the scale against a known length.',
  input: z.strictObject({ text: z.string() }),
  params: z.strictObject({}),
  output,
  errors: [
    'CIVIL_DWG_SAVE_AS_ASCII_DXF',
    'CIVIL_BINARY_SAVE_AS_ASCII_DXF',
    'CIVIL_DXF_LIMIT',
    'CIVIL_DXF_INVALID',
  ],
  runtimes: ['worker', 'node'],
  cost: { weight: 'light' },
  exposure: 'internal',
  dataClass: 'personal',
  run({ text }) {
    const d = readDxf(text);
    if (typeof d === 'string') return err(d);
    const working = [
      {
        ref: 'entities',
        formulaKey: 'drawing.readDxf',
        variables: { units: String(d.insUnits ?? 0) },
        result: String(d.entities.length),
      },
    ];
    return ok(
      { ...d, working },
      [
        'CIVIL_ESTIMATION_AID_ONLY',
        'CIVIL_VERIFY_BEFORE_CONSTRUCTION',
        'CIVIL_LOCAL_PRACTICE_VARIES',
        'CIVIL_NOT_PROFESSIONAL_REPLACEMENT',
      ].map((c) => warning(c)),
    );
  },
});
