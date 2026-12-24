import { describe, expect, it } from 'vitest';
import { sameSubject, subjectBox } from './closerCutout.ts';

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
});
