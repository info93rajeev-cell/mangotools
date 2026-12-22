import { describe, expect, it } from 'vitest';
import { emptyMember } from './memberDraft.ts';
import { draftToSketchInput, drawingLinksForMember } from './memberPreviewHelper.ts';
import { createSampleProject } from './sampleData.ts';

describe('EV-3 Member Live Preview & Drawing Link Helpers', () => {
  it('converts an editable member draft into a sketchable member structure cleanly', () => {
    const draft = emptyMember('beam');
    draft.label = 'B12';
    draft.values = { widthMm: '250', depthMm: '500', lengthMm: '4200', topBarCount: '3' };
    const member = draftToSketchInput(draft);
    expect(member.memberType).toBe('beam');
    if (member.memberType !== 'beam') return;
    expect(member.label).toBe('B12');
    expect(member.widthMm.value).toBe(250);
    expect(member.depthMm.value).toBe(500);
    expect(member.lengthMm.value).toBe(4200);
    expect(member.topBarCount.value).toBe(3);
  });

  it('extracts linked drawing sheets and mark counts for saved members', () => {
    const sample = createSampleProject();
    const f1Links = drawingLinksForMember(sample, 'f1-footing-set');
    expect(f1Links).toEqual([
      {
        drawingId: 's-01',
        sheetNumber: 'S-01',
        title: 'Foundation Plan',
        markCount: 2,
      },
    ]);
    expect(drawingLinksForMember(sample, 'missing-id')).toEqual([]);
  });
});
