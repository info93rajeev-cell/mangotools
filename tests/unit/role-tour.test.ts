import { describe, expect, it } from 'vitest';
import {
  advance,
  SCENE_MS,
} from '../../packages/ui/src/toolkit/construction-planner/tour/tourState.ts';
import { TOUR_CAPTIONS } from '../../packages/ui/src/toolkit/construction-planner/tour/tourStrings.ts';

describe('role tour', () => {
  const start = { index: 0, elapsed: 0, playing: true };

  it('moves to the next scene when one is over', () => {
    expect(advance({ ...start, elapsed: SCENE_MS - 100 }, 100, 6)).toEqual({
      index: 1,
      elapsed: 0,
      playing: true,
    });
  });

  it('keeps its place while it is held', () => {
    const held = { index: 2, elapsed: 3000, playing: false };
    expect(advance(held, 100, 6)).toBe(held);
  });

  it('stops at the end of the last scene', () => {
    expect(advance({ index: 5, elapsed: SCENE_MS - 50, playing: true }, 100, 6)).toEqual({
      index: 5,
      elapsed: SCENE_MS,
      playing: false,
    });
  });

  it('has a caption in both languages for each of the six scenes', () => {
    for (const captions of Object.values(TOUR_CAPTIONS)) {
      expect(captions).toHaveLength(6);
      for (const { title, text } of captions)
        for (const words of [title.hi, title.en, text.hi, text.en])
          expect(words.length).toBeGreaterThan(5);
    }
  });
});
