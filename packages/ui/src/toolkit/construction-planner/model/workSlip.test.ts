import { describe, expect, it } from 'vitest';
import { createSampleBuildModel } from './sampleBuildModel.ts';
import { buildWorkSlipData, buildWorkSlipText } from './workSlip.ts';

describe('CP-19 work slip (काम की पर्ची)', () => {
  it('includes only the chosen floor/room/trade and splits done, running and tomorrow', () => {
    const model = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
    const chosen = model.parts.filter(
      (p) => p.level === 0 && p.roomIds.includes('r0') && p.kind === 'wall',
    );
    const slip = buildWorkSlipData({
      projectName: 'राम नगर घर',
      filteredParts: chosen,
      allParts: model.parts,
      rooms: model.rooms,
      zone: '0',
      roomId: 'r0',
      trade: 'finishes',
      guards: { status: 'ready', byId: new Map(), heldUpBy: [] },
      lang: 'hi',
      date: '2026-12-22',
    });

    expect(slip.projectName).toBe('राम नगर घर');
    expect(slip.floor).toBe('भूतल');
    expect(slip.room).toBe('रसोई');
    expect(slip.trade).toBe('दीवार व फ़र्श');
    expect(slip.done.length + slip.running.length).toBeGreaterThan(0);

    const text = buildWorkSlipText(slip, 'hi');
    expect(text).toContain('काम की पर्ची');
    expect(text).toContain('राम नगर घर');
    expect(text).toContain('रसोई');
    expect(text).not.toContain('₹');
    expect(text).not.toContain('सदस्य');
  });

  it('surfaces open order guards from describePartGuard on blocked parts', () => {
    const model = createSampleBuildModel(new Date('2026-12-22T09:00:00Z'));
    const wall = model.parts.find((p) => p.id === 'WALL-H01@0');
    if (!wall) throw new Error('Expected WALL-H01@0 in sample model');
    const guards = {
      status: 'ready' as const,
      byId: new Map([
        [
          wall.id,
          {
            id: wall.id,
            openGuards: [{ code: 'conduit-and-boxes' as const, canOverride: true }],
          },
        ],
      ]),
      heldUpBy: [{ id: wall.id, code: 'conduit-and-boxes' as const, partIds: ['L1@0'] }],
    };
    const slip = buildWorkSlipData({
      projectName: 'Test House',
      filteredParts: [wall],
      allParts: model.parts,
      rooms: model.rooms,
      zone: '0',
      roomId: 'r0',
      trade: 'finishes',
      guards,
      lang: 'en',
      date: '2026-12-22',
    });
    expect(slip.running).toHaveLength(1);
    expect(slip.running[0]?.blockedBy).toContain('L1');
    const text = buildWorkSlipText(slip, 'en');
    expect(text).toContain('Finish first:');
    expect(text).toContain('L1');
  });
});
