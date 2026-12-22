import type { SiteRole } from '@mangotools/runtime';

/** Raise the number when the tour changes enough that people should see it again. */
export const TOUR_KEY_PREFIX = 'construction-tour-v1:';

export function hasSeenTour(role: SiteRole): boolean {
  try {
    return localStorage.getItem(TOUR_KEY_PREFIX + role) !== null;
  } catch {
    // Without storage it would open on every visit, so it stays in the menu only.
    return true;
  }
}

export function markTourSeen(role: SiteRole): void {
  try {
    localStorage.setItem(TOUR_KEY_PREFIX + role, '1');
  } catch {
    /* Optional browser state. */
  }
}

export const SCENE_MS = 7500;

export interface TourClock {
  index: number;
  elapsed: number;
  playing: boolean;
}

/** One tick of the film. The last scene stops at its end and waits for the person. */
export function advance(clock: TourClock, ms: number, scenes: number): TourClock {
  if (!clock.playing) return clock;
  const elapsed = clock.elapsed + ms;
  if (elapsed < SCENE_MS) return { ...clock, elapsed };
  if (clock.index >= scenes - 1) return { ...clock, elapsed: SCENE_MS, playing: false };
  return { index: clock.index + 1, elapsed: 0, playing: true };
}
