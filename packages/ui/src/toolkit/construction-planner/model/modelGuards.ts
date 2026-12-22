/** Order checks for the 3D progress tab, worked out by estimate.site.part-guards@1 (CP-17). */
import {
  type BuildPart,
  type ConstructionProject,
  getWorkerHost,
  type SiteStage,
} from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { z } from 'zod';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { GUARD_NOTES, GUARD_TEXTS, modelGuardStrings as gs } from './modelGuardStrings.ts';
import { modelText } from './modelStrings.ts';

const OPERATION = 'estimate.site.part-guards@1';
const PROP_STAGE = 'prop-removal@';
const code = z.enum([
  'slab-deshuttered',
  'conduit-and-boxes',
  'pressure-test',
  'prop-removal',
  'columns-cast',
]);
const outputSchema = z.object({
  parts: z.array(
    z.object({
      id: z.string(),
      openGuards: z.array(
        z.object({
          code,
          canOverride: z.boolean(),
          pendingPartIds: z.array(z.string()).optional(),
        }),
      ),
      notes: z
        .array(z.object({ check: z.enum(['pressure-test', 'conduit-and-boxes', 'columns-cast']) }))
        .optional(),
    }),
  ),
});
type PartChecks = z.infer<typeof outputSchema>['parts'][number];

export type PartGuards =
  | { status: 'loading' | 'failed' }
  | { status: 'ready'; byId: ReadonlyMap<string, PartChecks> };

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
      })),
    finishedPropRemovalLevels,
  };
  try {
    const result = await getWorkerHost().run(OPERATION, input, {});
    const parsed = outputSchema.safeParse(result.ok ? result.value : undefined);
    if (!parsed.success) return { status: 'failed' };
    return { status: 'ready', byId: new Map(parsed.data.parts.map((row) => [row.id, row])) };
  } catch {
    return { status: 'failed' };
  }
}

const NO_PARTS: readonly BuildPart[] = [];
const NO_STAGES: readonly SiteStage[] = [];

export function usePartGuards(project: ConstructionProject | null): PartGuards {
  const parts = project?.buildModel?.parts ?? NO_PARTS;
  const siteStages = project?.site?.stages ?? NO_STAGES;
  const [answer, setAnswer] = useState<{ parts: unknown; stages: unknown; guards: PartGuards }>();
  useEffect(() => {
    let alive = true;
    void runPartGuards(parts, siteStages).then((guards) => {
      if (alive) setAnswer({ parts, stages: siteStages, guards });
    });
    return () => {
      alive = false;
    };
  }, [parts, siteStages]);
  // An answer about older records must never clear a newer step.
  const current = answer?.parts === parts && answer.stages === siteStages;
  return current ? answer.guards : { status: 'loading' };
}

function pendingMarks(ids: readonly string[], all: readonly BuildPart[], lang: SiteLanguage) {
  const marks = ids.flatMap((id) => all.find((part) => part.id === id)?.mark ?? []);
  if (!marks.length) return '';
  const more = marks.length - 3;
  const extra = more > 0 ? (lang === 'hi' ? ` और ${more}` : ` +${more} more`) : '';
  return `: ${marks.slice(0, 3).join(', ')}${extra}`;
}

export function describePartGuard(
  part: BuildPart,
  allParts: readonly BuildPart[],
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
  return {
    blocked: open.length > 0,
    hardLock: open.some((guard) => !guard.canOverride),
    message: open
      .map(
        (guard) =>
          modelText(GUARD_TEXTS[guard.code], lang) +
          pendingMarks(guard.pendingPartIds ?? [], allParts, lang),
      )
      .join(' · '),
    note: (checks?.notes ?? []).map((row) => modelText(GUARD_NOTES[row.check], lang)).join(' '),
  };
}
