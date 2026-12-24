import type { BuildPart, PartFault } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { createSampleBuildModel } from './sampleBuildModel.ts';
import { buildWorkSlipData, buildWorkSlipText, type SlipChoice, slipFor } from './workSlip.ts';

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

  const all: SlipChoice = { trade: 'all', stepKey: '', worker: '' };
  const slipOf = (parts: BuildPart[], faults: PartFault[] = []) =>
    buildWorkSlipData({
      projectName: 'House',
      filteredParts: parts,
      allParts: parts,
      rooms: [{ id: 'r', name: 'LIVING', level: 0 }],
      faults,
      zone: 'all',
      roomId: '',
      trade: '',
      guards: { status: 'ready', byId: new Map(), heldUpBy: [] },
      lang: 'en',
      date: '2026-12-22',
    });
  const work = (kind: BuildPart['kind'], extra: Partial<BuildPart> = {}): BuildPart => ({
    id: `work:r:${kind}`,
    mark: `${kind} · LIVING · 0`,
    kind,
    level: 0,
    roomIds: ['r'],
    boxes: [],
    confirmed: true,
    schematic: true,
    log: [],
    ...extra,
  });

  it('shows work not started, sizes and the safety line on the first day', () => {
    const slip = slipFor(
      slipOf([
        work('ac-circuit', { facts: { circuit: 'C5', wire: '4 mm²', breaker: '20 A' } }),
        work('soil', { facts: { pipe: '110 mm', slope: '1:57' } }),
        work('cold-water'),
      ]),
      all,
    );
    expect(slip.notStarted).toHaveLength(3);
    const text = buildWorkSlipText(slip, 'en');
    expect(text).toContain('Not started:');
    expect(text).toContain('LIVING: AC circuit (C5) · Ground floor');
    expect(text).toContain('Circuit: C5 · Wire: 4 mm² · Breaker: 20 A');
    expect(text).toContain('Pipe: 110 mm · Slope: 1 in 57');
    expect(text).toContain('Size not written, ask the engineer');
    expect(text).toContain('Switch off the MCB');
    expect(text).not.toContain('· LIVING · 0');
  });

  it('keeps one trade and only the faults on its parts', () => {
    const fault = (partId: string): PartFault => ({
      id: `f-${partId}`,
      partId,
      description: partId,
      status: 'open',
      history: [{ id: `e-${partId}`, action: 'opened', date: '2026-12-20' }],
    });
    const started = [{ id: 's', step: 0, date: '2026-12-20' }];
    const data = slipOf(
      [work('light-circuit', { log: started }), work('ac-circuit'), work('soil')],
      [fault('work:r:light-circuit'), fault('work:r:soil')],
    );
    const electric = slipFor(data, { ...all, trade: 'electric' });
    expect(electric.running).toHaveLength(1);
    expect(electric.notStarted).toHaveLength(0);
    expect(electric.openFaults.map((f) => f.partId)).toEqual(['work:r:light-circuit']);
    const more = slipFor(data, { ...all, trade: 'electric', withNotStarted: true });
    expect(more.notStarted).toHaveLength(1);
    const water = slipFor(data, { ...all, trade: 'water' });
    expect(water.notStarted.map((item) => item.slipTrade)).toEqual(['water']);
    expect(buildWorkSlipText(water, 'en')).not.toContain('MCB');
  });
});
