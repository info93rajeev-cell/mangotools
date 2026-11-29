import { describe, expect, it } from 'vitest';
import { exportProject, importProject } from './export.ts';
import type { ConstructionProject } from './types.ts';

function project(): ConstructionProject {
  return {
    id: 'p',
    name: 'Test',
    schemaVersion: 1,
    version: 1,
    createdAt: '',
    updatedAt: '',
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt: '', comment: '', members: [] }],
    drawings: [],
  };
}
function bundle() {
  return JSON.parse(exportProject(project())) as {
    project: { revisions: { members: unknown[]; calculationOutput?: unknown }[] };
  };
}
describe('construction backup integrity', () => {
  it('rejects malformed members before exposing them to the editor', () => {
    const input = bundle();
    const revision = input.project.revisions[0];
    if (!revision) throw new Error('Missing test revision');
    revision.members = [{ id: 'bad', memberType: 'footing' }];
    expect(() => importProject(JSON.stringify(input))).toThrow('Invalid project');
  });
  it('rejects incomplete saved calculation output', () => {
    const input = bundle();
    const revision = input.project.revisions[0];
    if (!revision) throw new Error('Missing test revision');
    revision.calculationOutput = { totalConcreteVolumeM3: '999' };
    expect(() => importProject(JSON.stringify(input))).toThrow('Invalid project');
  });
  it('rejects duplicate revision numbers and a missing active revision', () => {
    const input = project();
    input.revisions.push({
      ...input.revisions[0],
      members: [],
    } as ConstructionProject['revisions'][number]);
    expect(() => importProject(exportProject(input))).toThrow('Invalid project');
    input.revisions.pop();
    input.currentRevisionNumber = 7;
    expect(() => importProject(exportProject(input))).toThrow('Invalid project');
  });
});
