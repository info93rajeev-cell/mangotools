/** Order checks for the 3D progress tab, worked out by estimate.site.part-guards@1 (CP-17). */
import {
  type BuildPart,
  type BuildRoom,
  type ConstructionProject,
  getWorkerHost,
  type SiteStage,
} from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { z } from 'zod';
import { uninspectedPours } from '../site/pourChecks.ts';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { shortRoomName, todayIsoDate } from './modelActions.ts';
import { GUARD_NOTES, GUARD_TEXTS, modelGuardStrings as gs } from './modelGuardStrings.ts';
import { modelText } from './modelStrings.ts';
import { partTitle } from './partLabels.ts';

const OPERATION = 'estimate.site.part-guards@1';
const PROP_STAGE = 'prop-removal@';
const WET_STAGE = 'wet-waterproofing';
const code = z.enum([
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
]);
const outputSchema = z.object({
  parts: z.array(
    z.object({
      id: z.string(),
      openGuards: z.array(
        z.object({
          code,
          canOverride: z.boolean(),
        }),
      ),
      notes: z
        .array(
          z.object({
            check: z.enum([
              'pressure-test',
              'conduit-and-boxes',
              'columns-cast',
              'slab-deshuttered',
              'board-and-earth',
            ]),
            roomIds: z.array(z.string()),
          }),
        )
        .optional(),
    }),
  ),
  heldUpBy: z.array(z.object({ id: z.string(), code, partIds: z.array(z.string()) })),
});
type Answer = z.infer<typeof outputSchema>;

export type PartGuards =
  | { status: 'loading' | 'failed' }
  | {
      status: 'ready';
      byId: ReadonlyMap<string, Answer['parts'][number]>;
      heldUpBy: Answer['heldUpBy'];
    };

export interface PartGuardResult {
  blocked: boolean;
  /** What must be finished first. */
  message: string;
  /** A question for the site, which does not stop the work. */
  note: string;
  /** True when even an engineer cannot override (slab prop removal, #473). */
  hardLock: boolean;
}

export async function runPartGuards(
  parts: readonly BuildPart[],
  siteStages: readonly SiteStage[],
  wallsCarrySlab = false,
): Promise<PartGuards> {
  const finishedPropRemovalLevels = siteStages
    .filter((stage) => stage.id.startsWith(PROP_STAGE) && stage.status === 'done')
    .map((stage) => Number(stage.id.slice(PROP_STAGE.length)));
  const input = {
    parts: parts
      .filter((part) => part.confirmed)
      .map(({ id, kind, level, roomIds, log }) => ({
        id,
        kind,
        level,
        roomIds,
        stepsDone: log.length,
        ...(log.length ? { lastStepOn: log.at(-1)?.date } : {}),
      })),
    uninspectedPours: uninspectedPours(siteStages),
    today: todayIsoDate(),
    tradeChecks: true,
    openWetLevels: siteStages
      .filter((stage) => stage.templateId === WET_STAGE && stage.status !== 'done')
      .map((stage) => stage.floor ?? 0),
    wallsCarrySlab,
    finishedPropRemovalLevels,
  };
  try {
    const result = await getWorkerHost().run(OPERATION, input, {});
    const parsed = outputSchema.safeParse(result.ok ? result.value : undefined);
    if (!parsed.success) return { status: 'failed' };
    const byId = new Map(parsed.data.parts.map((row) => [row.id, row]));
    return { status: 'ready', byId, heldUpBy: parsed.data.heldUpBy };
  } catch {
    return { status: 'failed' };
  }
}

const NO_PARTS: readonly BuildPart[] = [];
const NO_STAGES: readonly SiteStage[] = [];

export function usePartGuards(project: ConstructionProject | null): PartGuards {
  const parts = project?.buildModel?.parts ?? NO_PARTS;
  const siteStages = project?.site?.stages ?? NO_STAGES;
  const wallsCarrySlab = project?.buildModel?.wallsCarrySlab ?? false;
  const [answer, setAnswer] = useState<{
    parts: unknown;
    stages: unknown;
    walls: boolean;
    guards: PartGuards;
  }>();
  useEffect(() => {
    let alive = true;
    void runPartGuards(parts, siteStages, wallsCarrySlab).then((guards) => {
      if (alive) setAnswer({ parts, stages: siteStages, walls: wallsCarrySlab, guards });
    });
    return () => {
      alive = false;
    };
  }, [parts, siteStages, wallsCarrySlab]);
  // An answer about older records must never clear a newer step.
  const current =
    answer?.parts === parts && answer.stages === siteStages && answer.walls === wallsCarrySlab;
  return current ? answer.guards : { status: 'loading' };
}

function pendingMarks(
  ids: readonly string[],
  all: readonly BuildPart[],
  rooms: BuildRoom[],
  lang: SiteLanguage,
) {
  const marks = ids.flatMap((id) => {
    const part = all.find((row) => row.id === id);
    if (!part) return [];
    // Room work has no mark on a drawing, so it is called by its room and name.
    return part.schematic ? partTitle(part, rooms, lang) : part.mark;
  });
  if (!marks.length) return '';
  const more = marks.length - 3;
  const extra = more > 0 ? (lang === 'hi' ? ` और ${more}` : ` +${more} more`) : '';
  return `: ${marks.slice(0, 3).join(', ')}${extra}`;
}

function roomPrefix(ids: readonly string[], rooms: BuildRoom[], lang: SiteLanguage) {
  const names = ids.map((id) => shortRoomName(rooms, id, lang)).filter(Boolean);
  return names.length ? `${names.join(', ')}: ` : '';
}

export function describePartGuard(
  part: BuildPart,
  allParts: readonly BuildPart[],
  rooms: BuildRoom[],
  guards: PartGuards,
  lang: SiteLanguage,
): PartGuardResult {
  if (!part.confirmed) return { blocked: false, message: '', note: '', hardLock: false };
  if (guards.status !== 'ready') {
    const message = guards.status === 'failed' ? modelText(gs.failed, lang) : '';
    return { blocked: true, message, note: '', hardLock: true };
  }
  const checks = guards.byId.get(part.id);
  const open = checks?.openGuards ?? [];
  const held = guards.heldUpBy.filter((row) => row.id === part.id);
  return {
    blocked: open.length > 0,
    hardLock: open.some((guard) => !guard.canOverride),
    message: open
      .map(
        (guard) =>
          modelText(GUARD_TEXTS[guard.code], lang) +
          pendingMarks(
            held.find((row) => row.code === guard.code)?.partIds ?? [],
            allParts,
            rooms,
            lang,
          ),
      )
      .join(' · '),
    // While pipes of one room are pending, a question about the other room would only confuse.
    note: (checks?.notes ?? [])
      .filter((row) => !open.some((guard) => guard.code === row.check))
      .map((row) => roomPrefix(row.roomIds, rooms, lang) + modelText(GUARD_NOTES[row.check], lang))
      .join(' '),
  };
}
