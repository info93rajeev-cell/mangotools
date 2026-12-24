import { z } from 'zod';

// Keep the LM-1 step order here so the pure engine does not depend on runtime storage.
const windowKind = 'window';
export const BUILD_PART_STEPS = {
  footing: ['bars-formwork', 'cast', 'cured'],
  column: ['bars-formwork', 'cast', 'cured'],
  beam: ['bars-formwork', 'cast', 'cured'],
  slab: ['formwork', 'bars', 'cast', 'deshuttered'],
  wall: ['masonry', 'plaster', 'paint'],
  floor: ['base', 'tile'],
  door: ['frame', 'shutter'],
  [windowKind]: ['frame', 'shutter'],
  'light-circuit': ['conduit', 'wire', 'fittings-test'],
  'power-circuit': ['conduit', 'wire', 'fittings-test'],
  'ac-circuit': ['conduit', 'wire', 'fittings-test'],
  'distribution-board': ['conduit', 'wire', 'fittings-test'],
  earthing: ['pit', 'connected', 'fittings-test'],
  'cold-water': ['pipe', 'pressure-test', 'fixtures'],
  'hot-water': ['pipe', 'pressure-test', 'fixtures'],
  waste: ['pipe', 'pressure-test', 'fixtures'],
  soil: ['pipe', 'pressure-test', 'fixtures'],
  vent: ['pipe', 'pressure-test'],
  rainwater: ['pipe', 'pressure-test'],
  tank: ['base', 'placed', 'connected'],
  sump: ['base', 'placed', 'connected'],
  pump: ['placed', 'connected'],
  chamber: ['base', 'pressure-test'],
  'sewer-line': ['pipe', 'pressure-test'],
  'septic-tank': ['base', 'pressure-test', 'connected'],
} as const;

export type BuildPartKind = keyof typeof BUILD_PART_STEPS;
const kinds = Object.keys(BUILD_PART_STEPS) as [BuildPartKind, ...BuildPartKind[]];
const id = z
  .string()
  .min(1)
  .max(120)
  .refine((s) => s.trim().length > 0);
const part = z.strictObject({
  id,
  kind: z.enum(kinds),
  level: z.int().min(-1).max(60),
  roomIds: z.array(id).max(50),
  stepsDone: z.int().nonnegative(),
  /** Day of the last recorded step, so curing days can be counted. */
  lastStepOn: z.iso.date().optional(),
});
export type Part = z.infer<typeof part>;
export const guardInput = z.strictObject({
  parts: z.array(part).max(5000),
  /** Pours whose steel and shuttering check is still open under Work. */
  uninspectedPours: z
    .array(
      z.strictObject({
        kind: z.enum(['footing', 'column', 'beam', 'slab']),
        level: z.int().min(-1).max(60),
      }),
    )
    .max(260)
    .optional(),
  today: z.iso.date().optional(),
  /** A house without columns: the walls go up first and the slab rests on them. */
  wallsCarrySlab: z.boolean().optional(),
  /** Also hold circuit tests for the board and earthing, and taps for the floor tile. */
  tradeChecks: z.boolean().optional(),
  /** Floors whose bathroom water-filling check is still open under Work. */
  openWetLevels: z.array(z.int().min(-1).max(60)).max(62).optional(),
  finishedPropRemovalLevels: z.array(z.int().min(-1).max(60)).max(62).optional(),
});
export type GuardInput = z.infer<typeof guardInput>;
const guard = z.strictObject({
  code: z.enum([
    'slab-deshuttered',
    'conduit-and-boxes',
    'pressure-test',
    'prop-removal',
    'columns-cast',
    'steel-inspection',
    'curing-days',
    'walls-built',
    'board-and-earth',
    'tiles-done',
    'ponding-test',
  ]),
  canOverride: z.boolean(),
});
export type Guard = z.infer<typeof guard>;
export const guardOutput = z.strictObject({
  parts: z.array(
    z.strictObject({
      id,
      nextStep: z.enum(Object.values(BUILD_PART_STEPS).flat() as [string, ...string[]]).nullable(),
      openGuards: z.array(guard),
      notes: z
        .array(
          z.strictObject({
            code: z.literal('not-recorded'),
            check: z.enum([
              'pressure-test',
              'conduit-and-boxes',
              'columns-cast',
              'slab-deshuttered',
              'board-and-earth',
            ]),
            roomIds: z.array(id),
          }),
        )
        .optional(),
    }),
  ),
  /** Recorded parts that hold a step up, at most 50 for each open check. */
  heldUpBy: z.array(z.strictObject({ id, code: guard.shape.code, partIds: z.array(id).max(50) })),
  working: z.array(
    z.strictObject({
      ref: z.string(),
      formulaKey: z.string(),
      variables: z.record(z.string(), z.string()),
      result: z.string(),
    }),
  ),
});
export type GuardOutput = z.infer<typeof guardOutput>;
