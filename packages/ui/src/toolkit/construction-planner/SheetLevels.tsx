import type { Fields } from './drawingPlacement.ts';
import css from './placement.module.css';
import { placementText } from './placementStrings.ts';
import { defaults, floorFields, keys } from './sheetHeights.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

interface Props {
  values: Fields;
  levels: number[];
  choices: number[];
  lang: SiteLanguage;
  edit: (k: string, v: string) => void;
  toggle: (level: number) => void;
  resetLevel: (level: number) => void;
}
function FloorInputs(p: Props & { level: number }) {
  const t = (key: string) => placementText(key, p.lang);
  const values = floorFields(p.values, p.level);
  if (p.level === -1)
    return (
      <p>
        {t('foundationDepthMm')} · {values.foundationDepthMm || '—'}
      </p>
    );
  return (
    <fieldset>
      <legend>
        {t('level')} {p.level}
      </legend>
      <div class={css.inputs}>
        {keys.map((k) => (
          <label key={k}>
            {t(k)}
            <input
              required
              type="number"
              min={k === 'floorTopMm' ? 0 : 1}
              max="1000000"
              step="1"
              value={values[k] ?? ''}
              onInput={(e) => p.edit(p.level + k, e.currentTarget.value)}
            />
          </label>
        ))}
      </div>
      <button type="button" onClick={() => p.resetLevel(p.level)}>
        {t('reset')}
      </button>
    </fieldset>
  );
}
export function SheetLevels(p: Props) {
  const t = (key: string) => placementText(key, p.lang);
  return (
    <>
      <fieldset>
        <legend>{t('choose')}</legend>
        {p.choices.map((level) => (
          <label key={level} class={css.confirm}>
            <input
              type="checkbox"
              checked={p.levels.includes(level)}
              onChange={() => p.toggle(level)}
            />
            {level === -1 ? t('foundation') : `${t('level')} ${level}`}
          </label>
        ))}
      </fieldset>
      <strong>{t('defaults')}</strong>
      <div class={css.inputs}>
        {defaults.map((k) => (
          <label key={k}>
            {t(k)}
            <input
              required
              type="number"
              min={k === 'plinthMm' ? 0 : 1}
              max={k === 'depthMm' ? 1000000 - Number(p.values.plinthMm || 0) : 1000000}
              step="1"
              value={p.values[k] ?? ''}
              onInput={(e) => p.edit(k, e.currentTarget.value)}
            />
          </label>
        ))}
      </div>
      <p>{t('hint')}</p>
      {p.levels.map((level) => (
        <FloorInputs key={level} {...p} level={level} />
      ))}
    </>
  );
}
