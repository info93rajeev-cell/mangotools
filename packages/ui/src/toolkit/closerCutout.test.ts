import { describe, expect, it } from 'vitest';
import { lostShare, sameSubject, subjectBox } from './closerCutout.ts';

const mask = (w: number, h: number, on: (x: number, y: number) => boolean) =>
  Array.from({ length: w * h }, (_, i) => (on(i % w, Math.floor(i / w)) ? 255 : 0));

describe('closer look at the subject', () => {
  it('frames a small subject with some room, in photo pixels', () => {
    const alpha = mask(100, 100, (x, y) => x >= 40 && x < 60 && y >= 50 && y < 60);
    expect(subjectBox(alpha, 100, 100, 1000, 1000)).toEqual({ x: 384, y: 484, w: 232, h: 132 });
  });

  it('is not used when the subject fills the photo or there is none', () => {
    expect(
      subjectBox(
        mask(50, 50, () => true),
        50,
        50,
        500,
        500,
      ),
    ).toBeNull();
    expect(
      subjectBox(
        mask(50, 50, () => false),
        50,
        50,
        500,
        500,
      ),
    ).toBeNull();
  });

  it('keeps the first answer when the closer look settles on something else', () => {
    expect(sameSubject(1000, 960)).toBe(true);
    expect(sameSubject(1000, 400)).toBe(false);
    expect(sameSubject(1000, 1600)).toBe(false);
  });

  it('notices a dropped object, but not an edge that moved by one pixel', () => {
    const first = mask(
      60,
      60,
      (x, y) => y > 10 && y < 50 && ((x > 5 && x < 25) || (x > 35 && x < 55)),
    );
    const onePot = mask(60, 60, (x, y) => y > 10 && y < 50 && x > 5 && x < 25);
    const tighter = mask(
      60,
      60,
      (x, y) => y > 11 && y < 49 && ((x > 6 && x < 24) || (x > 36 && x < 54)),
    );
    expect(lostShare(first, onePot, 60, 60)).toBeGreaterThan(0.3);
    expect(lostShare(first, tighter, 60, 60)).toBe(0);
  });
});
