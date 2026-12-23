import { Field } from '../../../primitives/Field.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { amountInWords, spokenAmount } from './amountWords.ts';
import { type AreaUnit, areaEquivalents } from './areaConverter.ts';
import menuCss from './projectMenu.module.css';
import { formatInr, formatSiteDate } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { storeyLabel } from './stageBuilder.ts';
import { wizardStrings as wz } from './wizardStrings.ts';

const QUICK_STOREYS = [1, 2, 3, 4, 5] as const;

export function NameStep({
  lang,
  value,
  error,
  onChange,
}: {
  lang: SiteLanguage;
  value: string;
  error: string;
  onChange: (val: string) => void;
}) {
  return (
    <Field
      id="cp-wizard-name"
      label={pickText(s.step1Label, lang)}
      hideLabel
      help={pickText(s.step1Help, lang)}
      error={error || undefined}
    >
      <TextInput
        id="cp-wizard-name"
        name="projectName"
        class={css.inputLarge}
        value={value}
        placeholder={pickText(s.step1Placeholder, lang)}
        enterKeyHint="next"
        onValue={onChange}
      />
    </Field>
  );
}

export function AreaStep({
  lang,
  areaInput,
  areaUnit,
  error,
  onChangeArea,
  onChangeUnit,
}: {
  lang: SiteLanguage;
  areaInput: string;
  areaUnit: AreaUnit;
  error: string;
  onChangeArea: (val: string) => void;
  onChangeUnit: (unit: AreaUnit) => void;
}) {
  const equiv = areaEquivalents(areaInput, areaUnit);
  const units: { id: AreaUnit; label: string; short: string }[] = [
    { id: 'sqft', label: pickText(s.unitSqft, lang), short: 'sq ft' },
    { id: 'gaj', label: pickText(s.unitGaj, lang), short: lang === 'hi' ? 'गज़' : 'sq yd' },
    { id: 'sqm', label: pickText(s.unitSqm, lang), short: 'sq m' },
  ];
  const areaLabel =
    areaUnit === 'gaj'
      ? lang === 'hi'
        ? 'हर मंज़िल का बना क्षेत्रफल कितना है? (गज़ / sq yd)'
        : 'Built-up area per floor (sq yd / Gaj)'
      : areaUnit === 'sqm'
        ? lang === 'hi'
          ? 'हर मंज़िल का बना क्षेत्रफल कितना है? (वर्ग मीटर / sq m)'
          : 'Built-up area per floor (sq m)'
        : pickText(s.step2Label, lang);
  return (
    <div class={css.siteShell}>
      <fieldset class={css.fieldsetReset}>
        <legend class="visually-hidden">{areaLabel}</legend>
        <div class={css.unitButtons}>
          {units.map((u) => (
            <button
              key={u.id}
              type="button"
              class={css.unitBtn}
              aria-pressed={areaUnit === u.id}
              onClick={() => onChangeUnit(u.id)}
            >
              {u.label}
            </button>
          ))}
        </div>
      </fieldset>
      <Field
        id="cp-wizard-area"
        label={areaLabel}
        hideLabel
        help={pickText(s.step2Help, lang)}
        error={error || undefined}
      >
        <NumberField
          id="cp-wizard-area"
          name="areaPerFloor"
          class={css.inputLarge}
          value={areaInput}
          suffix={units.find((u) => u.id === areaUnit)?.short}
          enterKeyHint="next"
          onValue={onChangeArea}
        />
      </Field>
      {equiv && (
        <p class={css.equivalentNote} role="status">
          <strong>{pickText(s.areaEquivalentPrefix, lang)}</strong> {equiv.sqft} sq ft · {equiv.gaj}{' '}
          {pickText(s.unitGaj, lang)} · {equiv.sqm} {pickText(s.unitSqm, lang)}
        </p>
      )}
    </div>
  );
}

export function StoreysStep({
  lang,
  storeys,
  onChange,
}: {
  lang: SiteLanguage;
  storeys: number;
  onChange: (n: number) => void;
}) {
  const extraOptions = Array.from({ length: 55 }, (_, i) => i + 6).map((n) => ({
    value: String(n),
    label: storeyLabel(n, lang),
  }));
  return (
    <div class={css.siteShell}>
      <p class={css.leadText}>{pickText(s.step3Help, lang)}</p>
      <fieldset class={css.fieldsetReset}>
        <legend class="visually-hidden">{pickText(s.step3Label, lang)}</legend>
        <div class={css.storeyGrid}>
          {QUICK_STOREYS.map((n) => (
            <button
              key={n}
              type="button"
              class={css.storeyBtn}
              aria-pressed={storeys === n}
              onClick={() => onChange(n)}
            >
              {storeyLabel(n, lang)}
            </button>
          ))}
        </div>
      </fieldset>
      <Field id="cp-wizard-storeys-extra" label={pickText(s.otherStoreysLabel, lang)}>
        <Select
          id="cp-wizard-storeys-extra"
          value={storeys > 5 ? String(storeys) : ''}
          options={[{ value: '', label: '—' }, ...extraOptions]}
          onValue={(val) => {
            const parsed = Number(val);
            if (Number.isInteger(parsed) && parsed >= 6) onChange(parsed);
          }}
        />
      </Field>
    </div>
  );
}

export function StartDateStep({
  lang,
  value,
  error,
  onChange,
}: {
  lang: SiteLanguage;
  value: string;
  error: string;
  onChange: (val: string) => void;
}) {
  return (
    <div class={css.siteShell}>
      <Field
        id="cp-wizard-start-date"
        label={pickText(s.step4Label, lang)}
        hideLabel
        help={pickText(s.step4Help, lang)}
        error={error || undefined}
      >
        <input
          id="cp-wizard-start-date"
          name="startDate"
          type="date"
          class={css.inputLarge}
          value={value}
          onInput={(e) => onChange(e.currentTarget.value)}
        />
      </Field>
      {value && !error && (
        <p class={css.equivalentNote}>
          {pickText(s.startDateLabel, lang)}: <strong>{formatSiteDate(value, lang)}</strong>
        </p>
      )}
    </div>
  );
}

export function BudgetStep({
  lang,
  value,
  error,
  onChange,
}: {
  lang: SiteLanguage;
  value: string;
  error: string;
  onChange: (val: string) => void;
}) {
  const amount = spokenAmount(value);
  const words = value.trim() && !error ? amountInWords(amount, lang) : '';
  return (
    <div class={css.siteShell}>
      <Field
        id="cp-wizard-budget"
        label={pickText(s.step5Label, lang)}
        hideLabel
        help={pickText(s.step5Help, lang)}
        error={error || undefined}
      >
        <TextInput
          id="cp-wizard-budget"
          name="totalBudget"
          class={css.inputLarge}
          value={value}
          placeholder={wz.budgetExample[lang]}
          enterKeyHint="next"
          onValue={onChange}
        />
      </Field>
      {words && (
        <p class={css.equivalentNote} role="status">
          {pickText(s.budgetWord, lang)}: <strong>{formatInr(amount)}</strong> ({words})
        </p>
      )}
    </div>
  );
}

export function DrawingsStep({
  lang,
  fileNames,
  error,
  onSelectFiles,
}: {
  lang: SiteLanguage;
  fileNames: string[];
  error: string;
  onSelectFiles: (files: File[]) => void;
}) {
  return (
    <div class={css.siteShell}>
      <p class={css.leadText}>{pickText(s.step6PrivacyNote, lang)}</p>
      <div class={css.fileDropBox}>
        <p>{pickText(s.chooseFilesLabel, lang)}</p>
        <input
          id="cp-wizard-drawings"
          type="file"
          class={`visually-hidden ${menuCss.fileInput}`}
          multiple
          accept=".dxf,.pdf,.png,.jpg,.jpeg,.webp"
          onChange={(e) => onSelectFiles([...(e.currentTarget.files ?? [])])}
        />
        <label for="cp-wizard-drawings" class={menuCss.fileBtn}>
          <Icon name="file-plus" />
          {wz.chooseFile[lang]}
        </label>
      </div>
      {fileNames.length > 0 && (
        <div>
          <p>{pickText(s.selectedFilesCount, lang)}</p>
          <ul class={css.fileList}>
            {fileNames.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" class={css.leadText}>
          {error}
        </p>
      )}
    </div>
  );
}
