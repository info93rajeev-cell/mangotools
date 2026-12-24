import type { BuildModel, BuildPart } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { buildModelSchema } from '../../../../../runtime/src/construction-planner/build-part-schemas.ts';
import { recordPartStep } from './modelActions.ts';
import { modelStepLabel } from './modelStrings.ts';
import {
  EMPTY_TEST,
  isStepDateWrong,
  nextTest,
  readTest,
  saveFailedTest,
  testText,
} from './partTests.ts';

const pipe: BuildPart = {
  id: 'p',
  mark: 'WW1',
  kind: 'soil',
  level: 0,
  roomIds: ['bath'],
  boxes: [],
  confirmed: true,
  log: [{ id: 'l0', step: 0, date: '2026-12-10' }],
};
const model: BuildModel = { rooms: [{ id: 'bath', name: 'Bath', level: 0 }], parts: [pipe] };
const yes = { ...EMPTY_TEST, passed: 'yes' as const };

describe('leak and electrical tests on parts', () => {
  it('asks for the right test and never sends a drain to the pressure pump', () => {
    expect(nextTest(pipe)).toBe('drain');
    expect(nextTest({ ...pipe, kind: 'cold-water' })).toBe('supply');
    expect(nextTest({ ...pipe, log: [] })).toBeNull();
    expect(modelStepLabel('pressure-test', 'owner', 'hi', 'soil')).toBe('पानी भरकर लीकेज जाँच');
    expect(modelStepLabel('pressure-test', 'engineer', 'en', 'vent')).toContain('smoke');
    expect(modelStepLabel('pressure-test', 'owner', 'en', 'hot-water')).toBe('Pressure test');
    expect(modelStepLabel('base', 'owner', 'hi', 'tank')).toBe('टंकी का मज़बूत चबूतरा');
  });

  it('takes one answer from the owner and the safety answers from the engineer', () => {
    expect(readTest('circuit', EMPTY_TEST, 'en', 'owner').state).toBe('missing');
    expect(readTest('circuit', yes, 'en', 'owner')).toEqual({ state: 'passed', result: {} });
    expect(readTest('circuit', yes, 'en', 'engineer').state).toBe('missing');
    const full = { ...yes, earthJoined: 'yes' as const, rccbTripped: 'yes' as const };
    const reading = readTest('circuit', { ...full, insulation: '२०' }, 'en', 'engineer');
    expect(reading).toEqual({
      state: 'passed',
      result: { insulation: '20', earthJoined: true, rccbTripped: true },
    });
    expect(readTest('circuit', { ...yes, insulation: 'good' }, 'en', 'owner').state).toBe(
      'badNumber',
    );
  });

  it('turns a leak or a low reading into a fault, even when passed was pressed', () => {
    for (const insulation of ['0', '0.99'])
      expect(readTest('circuit', { ...yes, insulation }, 'en', 'owner').state).toBe('failed');
    const leak = readTest('drain', { ...EMPTY_TEST, passed: 'no', minutes: '10' }, 'en', 'owner');
    if (leak.state !== 'failed') throw Error(leak.state);
    const saved = saveFailedTest(model, {
      partId: 'p',
      reason: leak.reason,
      date: '2026-12-12',
      by: 'Mohan',
    });
    expect(saved.parts[0]?.log).toHaveLength(1);
    expect(saved.faults?.[0]).toMatchObject({ status: 'open', partId: 'p', roomId: 'bath' });
    expect(saved.faults?.[0]?.description).toBe('Leak found · Minutes held: 10');
    expect(buildModelSchema.safeParse(saved).success).toBe(true);
  });

  it('keeps the readings with the step', () => {
    const next = recordPartStep(model, 'p', {
      date: '2026-12-12',
      by: 'Mohan',
      test: { minutes: '10' },
    });
    const parsed = buildModelSchema.parse(JSON.parse(JSON.stringify(next)));
    expect(parsed.parts[0]?.log[1]?.test).toEqual({ minutes: '10' });
    expect(testText({ minutes: '10' }, 'en')).toBe('Test passed · Minutes held: 10');
  });

  it('refuses a day before the last step or after today', () => {
    expect(isStepDateWrong(pipe, '2026-12-09', '2026-12-20')).toBe(true);
    expect(isStepDateWrong(pipe, '2026-12-21', '2026-12-20')).toBe(true);
    expect(isStepDateWrong(pipe, '2026-12-10', '2026-12-20')).toBe(false);
  });
});
