import { Button } from '../../../primitives/Button.tsx';
import page from '../site/ownerPage.module.css';
import { projectStrings as pt } from '../site/projectStrings.ts';
import type { SiteLanguage } from '../site/siteStrings.ts';

/** Finding parts in a drawing is the engineer's work, so an owner is shown what he can do now. */
export function OwnerNoModel(props: {
  lang: SiteLanguage;
  onOpenWork: () => void;
  onOpenSample: () => void;
  onOpenDrawings: () => void;
}) {
  const { lang } = props;
  return (
    <section class={page.card} data-owner-no-model="">
      <h2>{pt.noModelTitle[lang]}</h2>
      <p>{pt.noModelBody[lang]}</p>
      <div class={page.actions}>
        <Button variant="primary" onClick={props.onOpenWork}>
          {pt.openWork[lang]}
        </Button>
        <Button onClick={props.onOpenSample}>{pt.showSample[lang]}</Button>
        <Button variant="ghost" onClick={props.onOpenDrawings}>
          {pt.openDrawings[lang]}
        </Button>
      </div>
    </section>
  );
}
