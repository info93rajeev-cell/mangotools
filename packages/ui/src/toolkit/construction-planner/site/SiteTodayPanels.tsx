import { Button } from '../../../primitives/Button.tsx';
import page from './ownerPage.module.css';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

export function TrustAndSafetyFooter({
  lang,
  onOpenBackup,
}: {
  lang: SiteLanguage;
  onOpenBackup: () => void;
}) {
  return (
    <section class={page.foot} aria-label={pickText(s.browserSaveTitle, lang)}>
      <div class={css.trustRow}>
        <span class={css.trustText}>{pickText(s.browserSaveBody, lang)}</span>
        <Button size="sm" icon="download" onClick={onOpenBackup}>
          {pickText(s.backupNowBtn, lang)}
        </Button>
      </div>
      <p>{pickText(s.safetyNotice, lang)}</p>
    </section>
  );
}
