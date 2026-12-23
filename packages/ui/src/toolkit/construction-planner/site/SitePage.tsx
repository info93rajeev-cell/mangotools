import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import css from './ownerPage.module.css';

/** Title, one line of guidance and the page's main buttons. */
export function PageHead(props: {
  id: string;
  title: string;
  hint?: ComponentChildren;
  children?: ComponentChildren;
}) {
  return (
    <header class={`${css.head} no-print`}>
      <div class={css.headText}>
        <h2 id={props.id}>{props.title}</h2>
        {props.hint && <p>{props.hint}</p>}
      </div>
      {props.children && <div class={css.actions}>{props.children}</div>}
    </header>
  );
}

export function PageTabs<T extends string>(props: {
  label: string;
  tabs: readonly { id: T; label: string }[];
  active: T;
  onSelect: (id: T) => void;
}) {
  return (
    <div class={`${css.tabs} no-print`} role="tablist" aria-label={props.label}>
      {props.tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={props.active === tab.id}
          onClick={() => props.onSelect(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

const WIDE = '(min-width: 1024px)';

/** On a wide screen the entry form stays open beside the table. */
export function useWideScreen(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const media = window.matchMedia(WIDE);
    const update = () => setWide(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return wide;
}
