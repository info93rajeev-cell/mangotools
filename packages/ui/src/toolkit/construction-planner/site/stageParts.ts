import {
  BUILD_PART_STEPS,
  type BuildPart,
  type BuildPartKind,
  type ConstructionProject,
  type SiteStage,
} from '@mangotools/runtime';
import { isPlace } from '../model/roomPlaces.ts';

const CIRCUITS: BuildPartKind[] = ['light-circuit', 'power-circuit', 'ac-circuit'];
const WIRING: BuildPartKind[] = [...CIRCUITS, 'distribution-board'];
const PIPES: BuildPartKind[] = ['cold-water', 'hot-water', 'waste', 'soil', 'vent', 'rainwater'];
const OUTSIDE: BuildPartKind[] = ['tank', 'sump', 'pump', 'chamber', 'sewer-line', 'septic-tank'];

/** Steps of each kind of 3D part that a finished stage says are complete. */
const STAGE_PARTS: Record<string, readonly [kinds: BuildPartKind[], steps: number][]> = {
  footing: [[['footing'], 2]],
  columns: [[['column'], 2]],
  'slab-steel': [
    [['beam'], 1],
    [['slab'], 2],
  ],
  'slab-concrete': [
    [['beam'], 2],
    [['slab'], 3],
  ],
  'prop-removal': [[['slab'], 4]],
  brickwork: [[['wall'], 1]],
  services: [
    [WIRING, 1],
    [PIPES, 2],
  ],
  'inside-plaster': [[['wall'], 2]],
  wiring: [[WIRING, 2]],
  'wet-waterproofing': [[['floor'], 1]],
  flooring: [[['floor'], 2]],
  'doors-windows': [[['door', 'window'], 2]],
  'inside-paint': [[['wall'], 3]],
  fittings: [[[...WIRING, 'earthing', ...PIPES], 3]],
  'outside-works': [[[...OUTSIDE, ...PIPES], 3]],
  'final-handover': [[[...WIRING, 'earthing', ...PIPES, ...OUTSIDE], 3]],
};

const isOutside = (part: BuildPart) => OUTSIDE.includes(part.kind) || part.roomIds.some(isPlace);

/** Rooms with a pipe, floor by floor. Only their floors are waterproofed. */
function wetRooms(parts: readonly BuildPart[]): Set<string> {
  const pipes = parts.filter((part) => PIPES.includes(part.kind));
  return new Set(pipes.flatMap((part) => part.roomIds.map((room) => `${part.level}/${room}`)));
}

/** Parts that belong to this stage: its floor, its rooms, or the roof and the yard. */
function belongs(
  part: BuildPart,
  stage: Pick<SiteStage, 'templateId' | 'floor'>,
  wet: Set<string>,
): boolean {
  if (stage.templateId === 'final-handover') return true;
  if (stage.templateId === 'outside-works') return isOutside(part);
  // One earth serves the whole house, so every floor's test waits for it.
  if (part.kind === 'earthing') return true;
  if (part.roomIds.some(isPlace)) return false;
  if (stage.floor !== undefined && part.level !== stage.floor) return false;
  if (stage.templateId !== 'wet-waterproofing') return true;
  return part.roomIds.some((room) => wet.has(`${part.level}/${room}`));
}

export interface StagePartProgress {
  total: number;
  pending: BuildPart[];
}

/** How the 3D record stands for this stage. Null when the 3D has no part of this work. */
export function stagePartProgress(
  project: Pick<ConstructionProject, 'buildModel'> | null,
  stage: Pick<SiteStage, 'templateId' | 'floor'>,
): StagePartProgress | null {
  const rules = STAGE_PARTS[stage.templateId];
  if (!rules) return null;
  let total = 0;
  const pending: BuildPart[] = [];
  const parts = project?.buildModel?.parts ?? [];
  const wet = wetRooms(parts);
  for (const part of parts) {
    const rule = rules.find(([kinds]) => kinds.includes(part.kind));
    if (!rule || !part.confirmed || !belongs(part, stage, wet)) continue;
    total += 1;
    const needed = Math.min(rule[1], BUILD_PART_STEPS[part.kind].length);
    if (part.log.length < needed) pending.push(part);
  }
  return total ? { total, pending } : null;
}

/** Photos on the hidden pipes of this floor, or null when the 3D has none of them. */
export function pipePhotoCount(
  project: Pick<ConstructionProject, 'buildModel'> | null,
  stage: Pick<SiteStage, 'templateId' | 'floor'>,
): number | null {
  if (stage.templateId !== 'services') return null;
  const hidden = (project?.buildModel?.parts ?? []).filter(
    (part) => part.level === (stage.floor ?? 0) && [...WIRING, ...PIPES].includes(part.kind),
  );
  if (!hidden.length) return null;
  const photos = hidden.flatMap((part) => part.log.flatMap((entry) => entry.photos ?? []));
  return photos.length;
}
