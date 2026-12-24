import { describe, expect, it } from 'vitest';
import { buildModelSchema } from './build-part-schemas.ts';
import { exportProject } from './export.ts';
import type { ConstructionProject } from './types.ts';

describe('buildModel faults schema & export', () => {
  it('accepts old projects without faults and new projects with valid faults', () => {
    const legacy = {
      rooms: [{ id: 'r1', name: 'Kitchen', level: 0 }],
      parts: [
        {
          id: 'p1',
          mark: 'C1',
          kind: 'column',
          level: 0,
          roomIds: ['r1'],
          boxes: [],
          confirmed: true,
          log: [],
        },
      ],
    };
    expect(buildModelSchema.safeParse(legacy).success).toBe(true);

    const withFault = {
      ...legacy,
      faults: [
        {
          id: 'f1',
          partId: 'p1',
          roomId: 'r1',
          description: 'Honeycombing at base',
          assignee: 'Mason',
          dueDate: '2026-12-30',
          status: 'open',
          history: [{ id: 'e1', action: 'opened', date: '2026-12-22', by: 'Rajeev' }],
        },
      ],
    };
    expect(buildModelSchema.safeParse(withFault).success).toBe(true);

    const badRef = {
      ...legacy,
      faults: [
        {
          id: 'f1',
          partId: 'missing-part',
          description: 'Orphan fault',
          status: 'open',
          history: [{ id: 'e1', action: 'opened', date: '2026-12-22' }],
        },
      ],
    };
    expect(buildModelSchema.safeParse(badRef).success).toBe(false);
  });

  it('strips fault photos when exporting without drawings', () => {
    const project = {
      id: 'proj-1',
      name: 'Test',
      createdAt: '2026-12-22T00:00:00.000Z',
      updatedAt: '2026-12-22T00:00:00.000Z',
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
        rooms: [],
        parts: [
          {
            id: 'p1',
            mark: 'C1',
            kind: 'column',
            level: 0,
            roomIds: [],
            boxes: [],
            confirmed: true,
            log: [],
          },
        ],
        faults: [
          {
            id: 'f1',
            partId: 'p1',
            description: 'Crack',
            photos: ['/9j/fake'],
            status: 'open',
            history: [{ id: 'e1', action: 'opened', date: '2026-12-22' }],
          },
        ],
      },
    } as unknown as ConstructionProject;

    const jsonNoDrawings = exportProject(project, { includeDrawings: false });
    expect(JSON.parse(jsonNoDrawings).project.buildModel.faults[0].photos).toBeUndefined();
    const jsonWithDrawings = exportProject(project, { includeDrawings: true });
    expect(JSON.parse(jsonWithDrawings).project.buildModel.faults[0].photos).toEqual(['/9j/fake']);
  });

  it('keeps the corner chosen for the pipes and refuses any other number', () => {
    expect(buildModelSchema.parse({ rooms: [], parts: [], pipeCorner: 2 }).pipeCorner).toBe(2);
    expect(buildModelSchema.safeParse({ rooms: [], parts: [], pipeCorner: 4 }).success).toBe(false);
  });
});
