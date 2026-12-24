import { Button } from '../../../primitives/Button.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { projectStrings as pt } from './projectStrings.ts';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

interface RoleChooserCardProps {
  lang: SiteLanguage;
  busy: boolean;
  storageAvailable: boolean;
  onChooseOwner: () => void;
  onChooseEngineer: () => void;
  onOpenBackup: () => void;
  onOpenSample: () => void;
}

export function RoleChooserCard({
  lang,
  busy,
  storageAvailable,
  onChooseOwner,
  onChooseEngineer,
  onOpenBackup,
  onOpenSample,
}: RoleChooserCardProps) {
  return (
    <section class={`${css.roleCard} no-print`} aria-labelledby="site-role-heading">
      <div class={css.roleHeader}>
        <div>
          <h2 id="site-role-heading" class={css.roleTitle}>
            {pickText(s.whoAreYou, lang)}
          </h2>
          <p class={css.leadText}>{pickText(s.roleIntro, lang)}</p>
        </div>
      </div>

      <div class={css.roleChoices}>
        <button
          type="button"
          class={`${css.choiceCard} ${css.choiceCardPrimary}`}
          disabled={!storageAvailable || busy}
          onClick={onChooseOwner}
        >
          <span class={css.choiceTop}>
            <span class={css.choiceIcon}>
              <Icon name="users" />
            </span>
            <span>{pickText(s.ownerChoiceTitle, lang)}</span>
          </span>
          <span class={css.choiceDesc}>{pickText(s.ownerChoiceDesc, lang)}</span>
          <span class={css.choiceCta}>
            <span>{pickText(s.ownerChoiceCta, lang)}</span>
            <Icon name="arrow-right" />
          </span>
        </button>

        <button
          type="button"
          class={css.choiceCard}
          disabled={!storageAvailable || busy}
          onClick={onChooseEngineer}
        >
          <span class={css.choiceTop}>
            <span class={`${css.choiceIcon} ${css.choiceIconAlt}`}>
              <Icon name="hard-hat" />
            </span>
            <span>{pickText(s.engineerChoiceTitle, lang)}</span>
          </span>
          <span class={css.choiceDesc}>{pickText(s.engineerChoiceDesc, lang)}</span>
          <span class={css.choiceCta}>
            <span>{pickText(s.engineerChoiceCta, lang)}</span>
            <Icon name="arrow-right" />
          </span>
        </button>
      </div>

      <div>
        <Button icon="eye" disabled={!storageAvailable || busy} onClick={onOpenSample}>
          {pt.seeSample[lang]}
        </Button>
      </div>

      <div class={css.roleFooter}>
        <span class={css.trustText}>
          <Icon name="lock" />
          <span>{pickText(s.browserSaveBody, lang)}</span>
        </span>
        <Button variant="secondary" icon="folder-open" onClick={onOpenBackup}>
          {pickText(s.openSavedBackupCta, lang)}
        </Button>
      </div>
    </section>
  );
}
