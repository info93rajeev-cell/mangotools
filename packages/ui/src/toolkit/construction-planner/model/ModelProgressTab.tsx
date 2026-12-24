import { useEffect, useState } from 'preact/hooks';
import type { ModelProgressViewProps } from './ModelProgressView.tsx';
import css from './modelProgress.module.css';
import { modelText, modelStrings as ms } from './modelStrings.ts';

type ViewComponent = (props: ModelProgressViewProps) => preact.JSX.Element;

/** Lazy-loads the WebGL 3D progress viewer only when the tab opens. */
export function ModelProgressTab(props: ModelProgressViewProps) {
  const [Comp, setComp] = useState<ViewComponent | null>(null);

  useEffect(() => {
    let active = true;
    void import('./ModelProgressView.tsx').then((mod) => {
      if (active) setComp(() => mod.ModelProgressView);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!Comp) {
    return (
      <section class={css.emptyCard} role="status">
        <p class={css.soft}>{modelText(ms.loadingViewer, props.lang)}</p>
      </section>
    );
  }
  return <Comp {...props} />;
}
