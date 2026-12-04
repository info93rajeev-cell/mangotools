import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import civilPackage from '../../../package.json' with { type: 'json' };
import { constructionPlanner } from './operation.ts';

describe('Construction Planner calculation provenance', () => {
  it('returns the actual package and reference versions through the validated output', async () => {
    const result = await constructionPlanner.run({
      projectId: 'test',
      projectName: 'Test',
      members: [],
    });
    if (!result.ok) throw new Error('Expected a successful planner result');
    const parsed = constructionPlanner.output.parse(result.value);
    const files = [
      './reference-data.ts',
      './rebar-compute.ts',
      './rebar-member-compute.ts',
      '../../lib/rebar-weight.ts',
    ];
    const hash = createHash('sha256');
    for (const file of files) {
      const content = readFileSync(new URL(file, import.meta.url), 'utf8');
      hash.update(file).update('\0').update(content.replaceAll('\r\n', '\n')).update('\0');
    }
    expect(parsed).toMatchObject({
      provenance: {
        engineVersion: civilPackage.version,
        referenceDataVersion: `sha256:${hash.digest('hex')}`,
      },
    });
  });
});
