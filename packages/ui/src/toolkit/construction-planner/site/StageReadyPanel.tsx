import type { SiteStage } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { lowCubeText } from './cubeResult.ts';
import page from './ownerPage.module.css';
import { formatSiteDate } from './siteFormat.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { isReopenedPour, undoStageStart } from './stageActions.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import { type SiteStageRecord, stageFullName } from './stageDependencies.ts';
import css from './stageFlow.module.css';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import type { StageReadiness } from './stageOrder.ts';

export function readyText(ready: StageReadiness, lang: SiteLanguage): string {
  if (ready.state === 'wait')
    return fl.notBeforeFmt(formatSiteDate(ready.notBefore ?? '', lang), lang);
  return fl[ready.state][lang];
}

/** Each piece of work that comes first, with a button that goes there. */
export function OpenFirstList({
  first,
  lang,
  role,
  onOpenStage,
}: {
  first: readonly SiteStage[];
  lang: SiteLanguage;
  role?: SiteRole | undefined;
  onOpenStage: (stageId: string) => void;
}) {
  if (!first.length) return null;
  return (
    <ul class={css.firstList}>
      {first.map((stage) => (
        <li key={stage.id}>
          <span>{lowCubeText(stage, lang, role)}</span>
          <Button size="sm" onClick={() => onOpenStage(stage.id)}>
            {fl.openFirst[lang]}
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** Whether the work can start, told before anybody presses the button. */
export function StageReadyPanel(props: {
  ready: StageReadiness;
  lang: SiteLanguage;
  role?: SiteRole | undefined;
  onOpenStage: (stageId: string) => void;
}) {
  const { ready, lang } = props;
  if (!ready.first.length)
    return (
      <p class={css.readyLine} data-ready={ready.state}>
        <Icon name={ready.state === 'ready' ? 'circle-check' : 'calendar'} />
        {readyText(ready, lang)}
      </p>
    );
  return (
    <section class={css.readyBox} data-ready={ready.state}>
      <strong>{fl.notReadyTitle[lang]}</strong>
      <OpenFirstList {...props} first={ready.first} />
    </section>
  );
}

/** For a start pressed by mistake. A pour that was opened again keeps its date in place of this. */
export function StageUndoStart({
  stage,
  busy,
  lang,
  role,
  onPatchStage,
}: {
  stage: SiteStageRecord;
  busy: boolean;
  lang: SiteLanguage;
  role?: SiteRole | undefined;
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void;
}) {
  const [asking, setAsking] = useState(false);
  if (stage.status !== 'in-progress' && stage.status !== 'blocked') return null;
  if (isReopenedPour(stage))
    return (
      <p class={page.muted} role="note">
        {fl.pourDateStaysFmt(formatSiteDate(stage.actualFinish ?? '', lang), lang)}
      </p>
    );
  if (!asking)
    return (
      <div>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAsking(true)}>
          {fl.undoStart[lang]}
        </Button>
      </div>
    );
  return (
    <InlineAlert tone="warning" role="alert">
      <p>{fl.undoStartAskFmt(stageFullName(stage, lang, role), lang)}</p>
      <div class={page.actions}>
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setAsking(false);
            onPatchStage(undoStageStart);
          }}
        >
          {fl.undoStartYes[lang]}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>
          {s.cancelWizardBtn[lang]}
        </Button>
      </div>
    </InlineAlert>
  );
}
