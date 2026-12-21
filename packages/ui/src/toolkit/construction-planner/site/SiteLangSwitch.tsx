import { Icon } from '../../../primitives/Icon.tsx';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

interface SiteLangSwitchProps {
  lang: SiteLanguage;
  compact?: boolean;
  onChange: (lang: SiteLanguage) => void;
}

export function SiteLangSwitch({ lang, compact = false, onChange }: SiteLangSwitchProps) {
  const btnClass = compact ? `${css.langBtn} ${css.langBtnCompact}` : css.langBtn;
  return (
    <fieldset class={css.langGroup}>
      <legend class="visually-hidden">{pickText(s.langToggleLabel, lang)}</legend>
      <span class="visually-hidden">
        <Icon name="globe" />
      </span>
      <button
        type="button"
        class={btnClass}
        aria-pressed={lang === 'hi'}
        onClick={() => onChange('hi')}
      >
        {s.langHindi.hi}
      </button>
      <button
        type="button"
        class={btnClass}
        aria-pressed={lang === 'en'}
        onClick={() => onChange('en')}
      >
        {s.langEnglish.en}
      </button>
    </fieldset>
  );
}
