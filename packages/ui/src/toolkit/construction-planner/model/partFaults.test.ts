import type { BuildModel } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import {
  activeFaultSummary,
  closePartFault,
  createPartFault,
  markFaultFixed,
  openFaultGuardWarning,
  reopenPartFault,
} from './partFaults.ts';

function sampleModel(): BuildModel {
  return {
    rooms: [{ id: 'r1', name: 'Bathroom', level: 0 }],
    parts: [
      {
        id: 'pipe1',
        mark: 'P1',
        kind: 'cold-water',
        level: 0,
        roomIds: ['r1'],
        boxes: [],
        confirmed: true,
        log: [],
      },
      {
        id: 'wall1',
        mark: 'W1',
        kind: 'wall',
        level: 0,
        roomIds: ['r1'],
        boxes: [],
        confirmed: true,
        log: [{ id: 'l1', step: 0, date: '2026-12-20' }],
      },
    ],
  };
}

describe('partFaults lifecycle & guards', () => {
  it('enforces two-step close and preserves append-only history across reopen', () => {
    let model = createPartFault(sampleModel(), {
      partId: 'pipe1',
      roomId: 'r1',
      description: 'Joint leak',
      assignee: 'Ramesh',
      dueDate: '2026-12-25',
      date: '2026-12-21',
    });
    const faultId = model.faults?.[0]?.id ?? '';
    expect(faultId).toBeTruthy();

    model = markFaultFixed(model, faultId, { by: 'Ramesh', date: '2026-12-22' });
    expect(model.faults?.[0]?.status).toBe('fixed');

    expect(() => closePartFault(model, faultId, { by: 'ramesh', date: '2026-12-22' })).toThrow(
      'FAULT_SAME_PERSON',
    );

    model = closePartFault(model, faultId, { by: 'Rajeev', date: '2026-12-23' });
    expect(model.faults?.[0]?.status).toBe('closed');
    expect(model.faults?.[0]?.history).toHaveLength(3);

    expect(() => reopenPartFault(model, faultId, { date: '2026-12-24', reason: '   ' })).toThrow(
      'FAULT_REASON_REQUIRED',
    );

    model = reopenPartFault(model, faultId, { date: '2026-12-24', reason: 'Leak returned' });
    expect(model.faults?.[0]?.status).toBe('open');
    expect(model.faults?.[0]?.history).toHaveLength(4);
  });

  it('warns on the faulted part and before plaster covers a concealed pipe fault', () => {
    const model = createPartFault(sampleModel(), {
      partId: 'pipe1',
      roomId: 'r1',
      description: 'Pressure drop',
      date: '2026-12-19',
    });
    const [pipe, wall] = model.parts;
    if (!pipe || !wall) throw new Error('missing test parts');

    expect(openFaultGuardWarning(pipe, model.parts, model.faults, 'en').blocked).toBe(true);
    const coverWarn = openFaultGuardWarning(wall, model.parts, model.faults, 'hi');
    expect(coverWarn.blocked).toBe(true);
    expect(coverWarn.message).toContain('Pressure drop');

    const summary = activeFaultSummary(model.faults);
    expect(summary.count).toBe(1);
    expect(summary.oldestDate).toBe('2026-12-19');
  });
});
