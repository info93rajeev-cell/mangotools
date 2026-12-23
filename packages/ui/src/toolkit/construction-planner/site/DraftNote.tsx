import { Button } from '../../../primitives/Button.tsx';
import page from './ownerPage.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import type { FormDraft } from './useFormDraft.ts';

/** "Your unfinished entry is back", with a button to throw it away. */
export function DraftNote({
  draft,
  lang,
}: {
  draft: Pick<FormDraft<object>, 'restored' | 'clear'>;
  lang: SiteLanguage;
}) {
  if (!draft.restored) return null;
  return (
    <p class={page.payLine} role="status" data-draft-back="">
      <span>{fl.draftBack[lang]}</span>
      <Button size="sm" variant="ghost" onClick={draft.clear}>
        {fl.draftClear[lang]}
      </Button>
    </p>
  );
}
