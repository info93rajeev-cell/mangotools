// Scheduling fields only, from docs/construction-planner/site-stage-template.yaml.
export interface Dependency {
  stage: string;
  at: 'once' | 'same' | 'below' | 'all' | 'top';
  wait: number;
  /** Counts only in a plan made with the wiring stage. Older plans keep their dates. */
  tradePlan?: true;
}
export interface Stage {
  id: string;
  phase: 'prepare' | 'foundation' | 'structure' | 'walls' | 'finishing' | 'handover';
  each: 'once' | 'floor';
  days: number;
  after: Dependency[];
  /** 'trade-plan' holds only in a plan made with the wiring stage. */
  hold: boolean | 'trade-plan';
  tradePlan?: true;
}
export const stages: readonly Stage[] = [
  { id: 'design', phase: 'prepare', each: 'once', days: 21, after: [], hold: false },
  {
    id: 'approvals',
    phase: 'prepare',
    each: 'once',
    days: 30,
    after: [{ stage: 'design', at: 'once', wait: 0 }],
    hold: true,
  },
  {
    id: 'site-setup',
    phase: 'prepare',
    each: 'once',
    days: 5,
    after: [{ stage: 'approvals', at: 'once', wait: 0 }],
    hold: false,
  },
  {
    id: 'layout',
    phase: 'foundation',
    each: 'once',
    days: 2,
    after: [{ stage: 'site-setup', at: 'once', wait: 0 }],
    hold: true,
  },
  {
    id: 'excavation',
    phase: 'foundation',
    each: 'once',
    days: 5,
    after: [{ stage: 'layout', at: 'once', wait: 0 }],
    hold: true,
  },
  {
    id: 'pcc',
    phase: 'foundation',
    each: 'once',
    days: 2,
    after: [{ stage: 'excavation', at: 'once', wait: 0 }],
    hold: false,
  },
  {
    id: 'footing',
    phase: 'foundation',
    each: 'once',
    days: 6,
    after: [{ stage: 'pcc', at: 'once', wait: 1 }],
    hold: true,
  },
  {
    id: 'plinth',
    phase: 'foundation',
    each: 'once',
    days: 8,
    after: [{ stage: 'footing', at: 'once', wait: 2 }],
    hold: true,
  },
  {
    id: 'backfill',
    phase: 'foundation',
    each: 'once',
    days: 5,
    after: [{ stage: 'plinth', at: 'once', wait: 3 }],
    hold: 'trade-plan',
  },
  {
    id: 'columns',
    phase: 'structure',
    each: 'floor',
    days: 5,
    after: [
      { stage: 'backfill', at: 'once', wait: 0 },
      { stage: 'slab-concrete', at: 'below', wait: 3 },
    ],
    hold: true,
  },
  {
    id: 'slab-steel',
    phase: 'structure',
    each: 'floor',
    days: 10,
    after: [{ stage: 'columns', at: 'same', wait: 1 }],
    hold: true,
  },
  {
    id: 'slab-concrete',
    phase: 'structure',
    each: 'floor',
    days: 1,
    after: [{ stage: 'slab-steel', at: 'same', wait: 0 }],
    hold: true,
  },
  {
    id: 'prop-removal',
    phase: 'structure',
    each: 'floor',
    days: 1,
    after: [{ stage: 'slab-concrete', at: 'same', wait: 14 }],
    hold: true,
  },
  {
    id: 'brickwork',
    phase: 'walls',
    each: 'floor',
    days: 12,
    after: [{ stage: 'prop-removal', at: 'same', wait: 0 }],
    hold: false,
  },
  {
    id: 'services',
    phase: 'walls',
    each: 'floor',
    days: 7,
    after: [{ stage: 'brickwork', at: 'same', wait: 3 }],
    hold: true,
  },
  {
    id: 'inside-plaster',
    phase: 'walls',
    each: 'floor',
    days: 10,
    after: [{ stage: 'services', at: 'same', wait: 0 }],
    hold: false,
  },
  {
    id: 'outside-plaster',
    phase: 'walls',
    each: 'once',
    days: 10,
    after: [{ stage: 'brickwork', at: 'all', wait: 7 }],
    hold: false,
  },
  {
    id: 'roof-waterproofing',
    phase: 'finishing',
    each: 'once',
    days: 5,
    after: [
      { stage: 'prop-removal', at: 'top', wait: 0 },
      { stage: 'brickwork', at: 'top', wait: 0, tradePlan: true },
    ],
    hold: true,
  },
  {
    id: 'wet-waterproofing',
    phase: 'finishing',
    each: 'floor',
    days: 4,
    after: [{ stage: 'inside-plaster', at: 'same', wait: 3 }],
    hold: true,
  },
  {
    id: 'wiring',
    phase: 'finishing',
    each: 'floor',
    days: 5,
    after: [{ stage: 'inside-plaster', at: 'same', wait: 7 }],
    hold: true,
    tradePlan: true,
  },
  {
    id: 'flooring',
    phase: 'finishing',
    each: 'floor',
    days: 10,
    after: [{ stage: 'wet-waterproofing', at: 'same', wait: 3 }],
    hold: false,
  },
  {
    id: 'doors-windows',
    phase: 'finishing',
    each: 'floor',
    days: 5,
    after: [{ stage: 'flooring', at: 'same', wait: 2 }],
    hold: false,
  },
  {
    id: 'inside-paint',
    phase: 'finishing',
    each: 'floor',
    days: 10,
    after: [
      { stage: 'doors-windows', at: 'same', wait: 0 },
      { stage: 'inside-plaster', at: 'same', wait: 21 },
      { stage: 'wiring', at: 'same', wait: 0, tradePlan: true },
    ],
    hold: false,
  },
  {
    id: 'outside-paint',
    phase: 'finishing',
    each: 'once',
    days: 7,
    after: [{ stage: 'outside-plaster', at: 'once', wait: 21 }],
    hold: false,
  },
  {
    id: 'fittings',
    phase: 'finishing',
    each: 'floor',
    days: 4,
    after: [
      { stage: 'inside-paint', at: 'same', wait: 0 },
      { stage: 'outside-works', at: 'once', wait: 0, tradePlan: true },
    ],
    hold: true,
  },
  {
    id: 'outside-works',
    phase: 'finishing',
    each: 'once',
    days: 10,
    after: [{ stage: 'outside-plaster', at: 'once', wait: 0 }],
    hold: 'trade-plan',
  },
  {
    id: 'final-handover',
    phase: 'handover',
    each: 'once',
    days: 5,
    after: [
      { stage: 'fittings', at: 'all', wait: 0 },
      { stage: 'roof-waterproofing', at: 'once', wait: 0 },
      { stage: 'outside-paint', at: 'once', wait: 0 },
      { stage: 'outside-works', at: 'once', wait: 0 },
    ],
    hold: true,
  },
];
