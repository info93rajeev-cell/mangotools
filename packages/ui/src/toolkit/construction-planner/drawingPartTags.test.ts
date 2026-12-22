import { describe, expect, it } from 'vitest';
import {
  acceptProposalsIntoModel,
  findProposedPartsFromText,
  type PdfTextItemBox,
} from './drawingPartTags.ts';

describe('CP-17 Part 2 drawing part proposals', () => {
  it('returns no-text for scans or image-only drawings', () => {
    const res = findProposedPartsFromText([], 's-01', 1);
    expect(res.status).toBe('no-text');
    expect(res.proposals).toHaveLength(0);
  });

  it('finds plan marks and ignores schedule table rows', () => {
    const items: PdfTextItemBox[] = [
      { text: 'F1', x: 0.1, y: 0.2, width: 0.03, height: 0.02 },
      { text: 'C1', x: 0.2, y: 0.25, width: 0.03, height: 0.02 },
      { text: 'B2', x: 0.3, y: 0.3, width: 0.03, height: 0.02 },
      { text: 'S1', x: 0.4, y: 0.35, width: 0.03, height: 0.02 },
      { text: 'FOOTING SCHEDULE', x: 0.1, y: 0.7, width: 0.2, height: 0.02 },
      { text: 'F9', x: 0.1, y: 0.78, width: 0.03, height: 0.02 },
    ];
    const res = findProposedPartsFromText(items, 's-01', 1);
    expect(res.status).toBe('found');
    expect(res.proposals.map((p) => p.mark)).toEqual(['F1', 'C1', 'B2', 'S1']);
  });

  it('accepts proposals into project.buildModel as confirmed parts without duplicates', () => {
    const res = findProposedPartsFromText(
      [
        { text: 'C1', x: 0.2, y: 0.2, width: 0.03, height: 0.02 },
        { text: 'C2', x: 0.4, y: 0.2, width: 0.03, height: 0.02 },
        { text: 'GRID A', x: 0.1, y: 0.1, width: 0.06, height: 0.02 },
      ],
      's-01',
      1,
    );
    const once = acceptProposalsIntoModel(undefined, res.proposals);
    expect(once.parts).toHaveLength(2);
    expect(once.parts.every((p) => p.confirmed)).toBe(true);
    const twice = acceptProposalsIntoModel(once, res.proposals);
    expect(twice.parts).toHaveLength(2);
  });
});
