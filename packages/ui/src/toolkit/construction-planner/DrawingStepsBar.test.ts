import type { BuildPart, ConstructionProject } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { computeDrawingSteps } from './DrawingStepsBar.tsx';
import { createEmptyProject } from './projectModel.ts';
import { sampleColumn } from './sampleMembers.ts';

/** A project where column C-1 was read from the schedule and one room is saved. */
function projectWithSizes(): ConstructionProject {
  const project = createEmptyProject('p', '2026-12-23T00:00:00.000Z');
  project.revisions[0].members = [{ ...sampleColumn(), label: 'C-1' }];
  project.buildModel = { rooms: [{ id: 'r1', name: 'Living', level: 0 }], parts: [] };
  return project;
}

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
    const steps = computeDrawingSteps(projectWithSizes(), [makePart()]);
    expect(steps.map((s) => [s.id, s.state])).toEqual([
      ['find', 'done'],
      ['sizes', 'done'],
      ['place', 'next'],
      ['rooms', 'done'],
    ]);
  });

  it('marks all steps done when parts have sizes, placement, and rooms exist', () => {
    const steps = computeDrawingSteps(projectWithSizes(), [
      makePart({
        boxes: [{ x: 0, y: 0, z: 0, dx: 300, dy: 300, dz: 3000 }],
      }),
    ]);
    expect(steps.every((s) => s.state === 'done')).toBe(true);
  });

  it('shows only the steps that a sheet of this kind can have', () => {
    const ids = (kind: 'architectural' | 'structural') =>
      computeDrawingSteps(null, [], kind).map((step) => step.id);
    expect(ids('architectural')).toEqual(['rooms']);
    expect(ids('structural')).toEqual(['find', 'sizes', 'place']);
  });
});
