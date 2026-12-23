import {
  BUILD_PART_STEPS,
  type BuildPart,
  type BuildPartKind,
  type ConstructionProject,
  type SiteStage,
} from '@mangotools/runtime';

const WIRING: BuildPartKind[] = ['light-circuit', 'power-circuit', 'ac-circuit'];
const PIPES: BuildPartKind[] = ['cold-water', 'hot-water', 'waste', 'soil', 'vent', 'rainwater'];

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
  flooring: [[['floor'], 2]],
  'doors-windows': [[['door', 'window'], 2]],
  'inside-paint': [[['wall'], 3]],
  fittings: [[[...WIRING, ...PIPES], 3]],
};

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
  for (const part of project?.buildModel?.parts ?? []) {
    const rule = rules.find(([kinds]) => kinds.includes(part.kind));
    const otherFloor = stage.floor !== undefined && part.level !== stage.floor;
    if (!rule || !part.confirmed || otherFloor) continue;
    total += 1;
    const needed = Math.min(rule[1], BUILD_PART_STEPS[part.kind].length);
    if (part.log.length < needed) pending.push(part);
  }
  return total ? { total, pending } : null;
}
