import type { BuildPart } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { slipFacts } from './partLabels.ts';

const rooms = [{ id: 'k', name: 'Kitchen', level: 0 }];
const circuit = (breaker: string): BuildPart => ({
  id: 'c',
  mark: 'P1',
  kind: 'power-circuit',
  level: 0,
  roomIds: ['k'],
  boxes: [],
  confirmed: true,
  facts: { wire: '2.5 mm²', breaker },
  log: [],
});

describe('work slip sizes', () => {
  it('carries the warning about a breaker that is too big for its wire', () => {
    expect(slipFacts(circuit('32 A'), 'en', rooms)).toMatch(/32 A · ⚠ .*breaker/i);
    expect(slipFacts(circuit('16 A'), 'en', rooms)).not.toContain('⚠');
  });
});
