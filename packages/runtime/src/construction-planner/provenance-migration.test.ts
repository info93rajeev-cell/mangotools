import { constructionPlanner } from '@mangotools/engine-civil';
import { describe, expect, it } from 'vitest';
import { exportProject, importProject } from './export.ts';
import { CURRENT_SCHEMA_VERSION } from './schemas.ts';
import { createMemoryProjectStore } from './storage.ts';
import type { ConstructionProject } from './types.ts';

const savedAt = '2026-12-04T12:00:00Z';
const provenance = { engineVersion: '0.1.1', referenceDataVersion: 'fixture-reference' };

async function calculatedProject(schemaVersion: number): Promise<ConstructionProject> {
  const result = await constructionPlanner.run({
    projectId: 'example',
    projectName: 'Example',
    members: [],
  });
  if (!result.ok) throw new Error('Expected calculation to succeed');
  const { provenance: _workerMetadata, ...calculationOutput } = result.value;
  return {
    id: 'example',
    name: 'Example',
    schemaVersion,
    version: 1,
    createdAt: savedAt,
    updatedAt: savedAt,
    currentRevisionNumber: 1,
    drawings: [
      {
        id: 'drawing',
        fileName: 'sample.pdf',
        fileSizeBytes: 3,
        mimeType: 'application/pdf',
        uploadedAt: savedAt,
      },
    ],
    revisions: [
      {
        revisionNumber: 1,
        comment: 'Calculated',
        createdAt: savedAt,
        members: [],
        calculationOutput,
      },
    ],
  };
}

describe('Construction Planner provenance migration', () => {
  it('migrates v1 JSON without inventing provenance or modifying saved calculations', async () => {
    const source = await calculatedProject(1);
    const legacy = JSON.stringify({ schemaVersion: 1, exportedAt: savedAt, project: source });
    const result = importProject(legacy);
    if (result.status !== 'success') throw new Error('Expected legacy import to succeed');
    expect(result.project.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(result.project.revisions).toEqual(source.revisions);
    expect(result.project.revisions[0]?.provenance).toBeUndefined();
  });

  it.each(['created', 'copied', 'replaced'] as const)(
    'preserves versions and drawings when %s',
    async (action) => {
      const project = await calculatedProject(2);
      project.revisions[0].provenance = provenance;
      const bytes = Uint8Array.of(17, 23, 41).buffer;
      const json = exportProject(project, { drawingBinaries: new Map([['drawing', bytes]]) });
      expect(JSON.parse(json).schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
      const options =
        action === 'created'
          ? undefined
          : {
              existingProjectIds: [project.id],
              onConflict: action === 'copied' ? ('copy' as const) : ('replace' as const),
            };
      const result = importProject(json, options);
      if (result.status !== 'success') throw new Error('Expected the backup to import');
      expect(result.action).toBe(action);
      expect(result.project.revisions[0]?.provenance).toEqual(provenance);
      expect(result.drawingBinaries?.get(result.project.drawings[0]?.id ?? '')).toEqual(bytes);
    },
  );

  it('rejects rewriting provenance on a stored revision', async () => {
    const store = createMemoryProjectStore();
    const source = await calculatedProject(2);
    source.revisions[0].provenance = provenance;
    await store.saveProject(source);
    source.revisions[0].provenance = { ...provenance, engineVersion: '0.1.9' };
    await expect(store.saveProject(source)).rejects.toThrow('immutable');
    expect((await store.getProject(source.id))?.revisions[0]?.provenance).toEqual(provenance);
  });
});
