import type { ConstructionProject, SiteManagement } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { doneStagesWithOverrides, formatPartFaultLine, formatSiteIssueLine } from './PrintDues.tsx';
import { overrideText } from './stageStop.ts';

function sampleProject(): ConstructionProject {
  return {
    id: 'p1',
    name: 'Test',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
    version: 1,
    currentRevisionNumber: 1,
    overview: {
      projectName: 'Test',
      location: '',
      projectType: 'residential',
      floors: 'G+1',
      sitePortion: 'Main',
      unitSystem: 'metric',
      concreteStandard: 'IS 456:2000',
      rebarStandard: 'IS 1786:2008',
    },
    drawings: [],
    revisions: [],
    buildModel: {
      rooms: [{ id: 'r1', name: 'Kitchen', level: 0 }],
      parts: [
        {
          id: 'pt1',
          mark: 'CW1',
          kind: 'cold-water',
          level: 0,
          roomIds: ['r1'],
          boxes: [],
          confirmed: true,
          log: [],
        },
      ],
      faults: [
        {
          id: 'f1',
          partId: 'pt1',
          description: 'Joint leak',
          status: 'open',
          history: [{ id: 'e1', action: 'opened', date: '2026-12-20' }],
        },
      ],
    },
    site: {
      role: 'owner',
      stages: [
        {
          id: 'prop-removal@0',
          templateId: 'prop-removal',
          floor: 0,
          status: 'done',
          progressPercent: 100,
          checksDone: [],
          overrides: [
            {
              date: '2026-12-18',
              by: 'Sharma',
              reason: 'Cube test passed early',
              skipped: ['slab-concrete@0'],
            },
          ],
        },
      ],
      workers: [],
      attendance: {},
      workerPayments: [],
      materials: [],
      expenses: [],
      issues: [
        {
          id: 'i1',
          date: '2026-12-19',
          description: 'Damp patch on wall',
          stageId: 'prop-removal@0',
          trade: 'Plumber',
        },
      ],
    },
  } as unknown as ConstructionProject;
}

describe('PrintDues formatting', () => {
  it('prints room · part: fault for 3D part faults and stage · trade: fault for non-3D issues', () => {
    const project = sampleProject();
    const fault = project.buildModel?.faults?.[0];
    const site = project.site as SiteManagement;
    const issue = site.issues?.[0];
    if (!fault || !issue) throw new Error('missing fixtures');

    expect(formatPartFaultLine(project, fault)).toBe('Kitchen · CW1: Joint leak');
    expect(formatSiteIssueLine(site, issue, 'en')).toContain('Plumber: Damp patch on wall');
  });

  it('finds done stages with overrides and formats reason, name, and date', () => {
    const site = sampleProject().site as SiteManagement;
    const overridden = doneStagesWithOverrides(site);
    expect(overridden).toHaveLength(1);
    const stage = overridden[0];
    if (!stage) throw new Error('missing stage');
    expect(overrideText(stage, 'en', 'owner')).toContain('Sharma: Cube test passed early');
    expect(stage.overrides?.at(-1)?.date).toBe('2026-12-18');
  });
});
