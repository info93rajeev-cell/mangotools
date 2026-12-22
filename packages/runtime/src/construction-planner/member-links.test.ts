import { describe, expect, it } from 'vitest';
import { exportProject, importProject } from './export.ts';
import type { MemberSiteLink } from './member-link-types.ts';
import { CURRENT_SCHEMA_VERSION } from './schemas.ts';
import type { ConstructionProject } from './types.ts';

const at = '2026-12-22T06:00:00Z';
const mark = { drawingId: 's-02', page: 1, x: 0.2, y: 0.3, width: 0.1, height: 0.05 };
const link: MemberSiteLink = {
  memberId: 'C1',
  marks: [mark],
  stageId: 'columns@0',
  done: [{ id: 'e1', date: '2026-12-22', count: 8 }],
};

function project(memberLinks: unknown): ConstructionProject {
  return {
    id: 'home',
    name: 'Home',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    version: 1,
    createdAt: at,
    updatedAt: at,
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt: at, comment: 'Start', members: [] }],
    drawings: [],
    memberLinks: memberLinks as MemberSiteLink[],
  };
}

function importLinks(memberLinks: unknown) {
  const bundle = { schemaVersion: CURRENT_SCHEMA_VERSION, exportedAt: at };
  return () => importProject(JSON.stringify({ ...bundle, project: project(memberLinks) }));
}

describe('member links', () => {
  it('survive a backup round trip', () => {
    const result = importProject(exportProject(project([link])));
    if (result.status !== 'success') throw new Error('Expected import to succeed');
    expect(result.project.memberLinks).toEqual([link]);
  });

  it('reject marks outside the page, repeated members and zero pieces', () => {
    expect(importLinks([{ ...link, marks: [{ ...mark, x: 0.95 }] }])).toThrow('Invalid');
    expect(importLinks([link, link])).toThrow('Invalid');
    expect(importLinks([{ ...link, done: [{ ...link.done[0], count: 0 }] }])).toThrow('Invalid');
  });
});
