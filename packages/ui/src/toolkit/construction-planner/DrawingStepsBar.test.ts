import type { BuildPart, ConstructionProject } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { computeDrawingSteps } from './DrawingStepsBar.tsx';

function makePart(overrides: Partial<BuildPart> = {}): BuildPart {
  return {
    id: 'p1',
    mark: 'C1',
    kind: 'column',
    level: 0,
    roomIds: [],
    boxes: [],
    confirmed: true,
    log: [],
    ...overrides,
  };
}

describe('computeDrawingSteps', () => {
  it('marks Find parts as the next step when sheet has no parts', () => {
    const steps = computeDrawingSteps(null, []);
    expect(steps.map((s) => [s.id, s.state])).toEqual([
      ['find', 'next'],
      ['sizes', 'pending'],
      ['place', 'pending'],
      ['rooms', 'pending'],
    ]);
  });

  it('ticks finished steps and highlights the first remaining one', () => {
    const steps = computeDrawingSteps(
      { buildModel: { rooms: [{ id: 'r1' }] } } as unknown as ConstructionProject,
      [makePart({ facts: { size: '230×300' } })],
    );
    expect(steps.map((s) => [s.id, s.state])).toEqual([
      ['find', 'done'],
      ['sizes', 'done'],
      ['place', 'next'],
      ['rooms', 'done'],
    ]);
  });

  it('marks all steps done when parts have sizes, placement, and rooms exist', () => {
    const steps = computeDrawingSteps(
      { buildModel: { rooms: [{ id: 'r1' }] } } as unknown as ConstructionProject,
      [
        makePart({
          facts: { bars: '4-16T' },
          boxes: [{ x: 0, y: 0, z: 0, w: 0.3, d: 0.3, h: 3 }],
        }),
      ],
    );
    expect(steps.every((s) => s.state === 'done')).toBe(true);
  });
});
