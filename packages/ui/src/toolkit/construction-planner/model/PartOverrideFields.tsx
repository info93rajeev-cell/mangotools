import type { SiteLanguage } from '../site/siteStrings.ts';
import css from './modelProgress.module.css';
import { modelText, modelStrings as ms } from './modelStrings.ts';

export function PartOverrideFields(props: {
  lang: SiteLanguage;
  overrideOn: boolean;
  overrideName: string;
  overrideReason: string;
  onToggle: (v: boolean) => void;
  onName: (v: string) => void;
  onReason: (v: string) => void;
}) {
  const { lang, overrideOn, overrideName, overrideReason, onToggle, onName, onReason } = props;
  return (
    <div class={css.overrideBox}>
      <strong>{modelText(ms.overrideTitle, lang)}</strong>
      <label class={css.checkboxRow}>
        <input
          type="checkbox"
          checked={overrideOn}
          onChange={(e) => onToggle(e.currentTarget.checked)}
        />
        <span>{modelText(ms.overrideCheckbox, lang)}</span>
      </label>
      {overrideOn && (
        <>
          <input
            class={css.input}
            type="text"
            placeholder={modelText(ms.overrideNameLabel, lang)}
            value={overrideName}
            onInput={(e) => onName(e.currentTarget.value)}
          />
          <input
            class={css.input}
            type="text"
            placeholder={modelText(ms.overrideReasonLabel, lang)}
            value={overrideReason}
            onInput={(e) => onReason(e.currentTarget.value)}
          />
        </>
      )}
    </div>
  );
}
