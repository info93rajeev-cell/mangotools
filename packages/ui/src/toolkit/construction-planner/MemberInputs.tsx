import { MemberFieldInput } from './MemberFieldInput.tsx';
import { MemberMethodInputs } from './MemberMethodInputs.tsx';
import type { MemberDraft } from './memberDraft.ts';
import styles from './memberEditor.module.css';
import { memberFields } from './memberFields.ts';
import type { MemberNotice } from './memberValidation.ts';
import { memberStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { MemberType } from './types.ts';

interface Props {
  draft: MemberDraft;
  setDraft: (draft: MemberDraft) => void;
  disabled: boolean;
  errors: MemberNotice[];
  warnings: MemberNotice[];
  lang?: SiteLanguage;
}

export function MemberInputs({ draft, setDraft, disabled, errors, warnings, lang = 'en' }: Props) {
  const change = (patch: Partial<MemberDraft>) =>
    setDraft({ ...draft, ...patch, confirmed: false });
  return (
    <fieldset disabled={disabled} class={styles.inputs}>
      <label>
        {memberStr('label', lang)}
        <input
          id="member-label"
          aria-invalid={errors.some((e) => e.key === 'label') || undefined}
          aria-describedby={
            errors.some((e) => e.key === 'label') ? 'member-label-error' : undefined
          }
          required
          value={draft.label}
          onInput={(e) => change({ label: e.currentTarget.value })}
        />
      </label>
      {errors
        .filter((e) => e.key === 'label')
        .map((e) => (
          <small id="member-label-error" key={e.key}>
            {e.message}
          </small>
        ))}
      <label>
        {memberStr('type', lang)}
        <select
          value={draft.type}
          onChange={(e) =>
            change({
              type: e.currentTarget.value as MemberType,
              values: { steelGrade: draft.values.steelGrade ?? '' },
            })
          }
        >
          {(['footing', 'column', 'beam', 'slab'] as const).map((type) => (
            <option key={type} value={type}>
              {memberStr(type, lang)}
            </option>
          ))}
        </select>
      </label>
      <MemberMethodInputs draft={draft} change={change} errors={errors} lang={lang} />
      {memberFields(draft.type, draft.method).map((field) => (
        <MemberFieldInput
          key={field.key}
          field={field}
          value={draft.values[field.key] ?? ''}
          errors={errors}
          warnings={warnings}
          lang={lang}
          onChange={(value) => change({ values: { ...draft.values, [field.key]: value } })}
        />
      ))}
    </fieldset>
  );
}
