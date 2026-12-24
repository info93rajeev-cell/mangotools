import type { SiteRole } from '@mangotools/runtime';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { pickText, type SiteLanguage } from '../site/siteStrings.ts';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import { ENGINEER_SCENES } from './EngineerScenes.tsx';
import { OWNER_SCENES } from './OwnerScenes.tsx';
import css from './tour.module.css';
import { advance, SCENE_MS, type TourClock } from './tourState.ts';
import { TOUR_CAPTIONS, tourStrings as ts } from './tourStrings.ts';

const TICK_MS = 100;

function prefersStill(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The film clock. It also holds or releases every running drawing inside the stage. */
function useFilm(scenes: number) {
  const stage = useRef<SVGSVGElement>(null);
  const [clock, setClock] = useState<TourClock>(() => ({
    index: 0,
    elapsed: 0,
    playing: !prefersStill(),
  }));
  const { index, playing } = clock;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setClock((c) => advance(c, TICK_MS, scenes)), TICK_MS);
    const stopWhenHidden = () => {
      if (document.hidden) setClock((c) => ({ ...c, playing: false }));
    };
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', stopWhenHidden);
    };
  }, [playing, scenes]);
  useLayoutEffect(() => {
    for (const drawing of stage.current?.getAnimations({ subtree: true }) ?? []) {
      if (playing) {
        if (drawing.playState === 'paused') drawing.play();
      } else if (clock.elapsed === 0) {
        // A scene opened while stopped is shown complete, so nothing is missing.
        drawing.finish();
      } else drawing.pause();
    }
  }, [index, playing]);
  const go = (to: number) =>
    setClock((c) => ({
      index: Math.max(0, Math.min(scenes - 1, to)),
      elapsed: 0,
      playing: c.playing || (c.elapsed >= SCENE_MS && !prefersStill()),
    }));
  const toggle = () => setClock((c) => ({ ...c, playing: !c.playing }));
  return { stage, clock, go, toggle };
}

function SceneBars(props: {
  titles: readonly string[];
  clock: TourClock;
  stepWord: string;
  onGo: (index: number) => void;
}) {
  const { titles, clock, stepWord, onGo } = props;
  const fill = (i: number) =>
    i < clock.index ? 100 : i > clock.index ? 0 : Math.min(100, (clock.elapsed / SCENE_MS) * 100);
  return (
    <div class={css.bars}>
      {titles.map((title, i) => (
        <button
          key={title}
          type="button"
          class={css.bar}
          aria-label={`${stepWord} ${i + 1}: ${title}`}
          aria-current={i === clock.index ? 'step' : undefined}
          onClick={() => onGo(i)}
        >
          <span>
            <i style={{ width: `${fill(i)}%` }} />
          </span>
        </button>
      ))}
    </div>
  );
}

export interface RoleTourProps {
  role: SiteRole;
  lang: SiteLanguage;
  onClose: () => void;
}

/** A short film of the app for the chosen role. It runs by itself and can be held or skipped. */
export function RoleTour({ role, lang, onClose }: RoleTourProps) {
  const scenes = role === 'owner' ? OWNER_SCENES : ENGINEER_SCENES;
  const captions = TOUR_CAPTIONS[role];
  const { stage, clock, go, toggle } = useFilm(scenes.length);
  const dialog = usePlannerDialog(true, onClose);
  const Scene = scenes[clock.index];
  const caption = captions[clock.index];
  const last = clock.index === scenes.length - 1;
  const ended = last && clock.elapsed >= SCENE_MS;
  const text = (key: keyof typeof ts) => pickText(ts[key], lang);
  return (
    <div
      ref={dialog}
      class={`${css.backdrop} no-print`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-tour-title"
    >
      <div class={css.player}>
        <div class={css.head}>
          <h2 id="role-tour-title">{text(role === 'owner' ? 'titleOwner' : 'titleEngineer')}</h2>
          <Button variant="secondary" onClick={onClose}>
            {text('skip')}
          </Button>
        </div>
        <SceneBars
          titles={captions.map((c) => pickText(c.title, lang))}
          clock={clock}
          stepWord={text('step')}
          onGo={go}
        />
        <svg ref={stage} class={css.stage} viewBox="0 0 400 250" aria-hidden="true">
          <Scene key={clock.index} lang={lang} />
        </svg>
        <div class={css.caption} aria-live="polite">
          <h3>
            {clock.index + 1}. {pickText(caption.title, lang)}
          </h3>
          <p>{pickText(caption.text, lang)}</p>
          {last && <p>{text('again')}</p>}
        </div>
        <div class={css.controls}>
          <div>
            <Button
              variant="secondary"
              disabled={clock.index === 0}
              onClick={() => go(clock.index - 1)}
            >
              {text('back')}
            </Button>
            <Button variant="secondary" onClick={() => (ended ? go(0) : toggle())}>
              {text(ended ? 'replay' : clock.playing ? 'pause' : 'play')}
            </Button>
          </div>
          <Button variant="primary" onClick={() => (last ? onClose() : go(clock.index + 1))}>
            {text(last ? 'start' : 'next')}
          </Button>
        </div>
      </div>
    </div>
  );
}
