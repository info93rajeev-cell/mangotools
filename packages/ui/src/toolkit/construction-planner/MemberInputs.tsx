import { MemberFieldInput } from './MemberFieldInput.tsx';
import type { MemberDraft } from './memberDraft.ts';
import styles from './memberEditor.module.css';
import { memberFields } from './memberFields.ts';
import { memberStrings as t } from './memberStrings.ts';
import type { MemberNotice } from './memberValidation.ts';
import type { MemberType } from './types.ts';

interface Props {
  draft: MemberDraft;
  setDraft: (draft: MemberDraft) => void;
  disabled: boolean;
  errors: MemberNotice[];
  warnings: MemberNotice[];
}
export function MemberInputs({ draft, setDraft, disabled, errors, warnings }: Props) {
  const change = (patch: Partial<MemberDraft>) =>
    setDraft({ ...draft, ...patch, confirmed: false });
  return (
    <fieldset disabled={disabled} class={styles.inputs}>
      <label>
        {t.label}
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
        {t.type}
        <select
          value={draft.type}
          onChange={(e) => change({ type: e.currentTarget.value as MemberType, values: {} })}
        >
          {(['footing', 'column', 'beam', 'slab'] as const).map((type) => (
            <option key={type} value={type}>
              {t[type]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t.method}
        <select
          id="member-method"
          aria-invalid={errors.some((e) => e.key === 'method') || undefined}
          aria-describedby={
            errors.some((e) => e.key === 'method') ? 'member-method-error' : undefined
          }
          required
          value={draft.method}
          onChange={(e) => change({ method: e.currentTarget.value })}
        >
          <option value="">{t.choose}</option>
          <option value="is2502-method-a">{t.methodA}</option>
          <option value="site-practice-method-b">{t.methodB}</option>
        </select>
      </label>
      {errors
        .filter((e) => e.key === 'method')
        .map((e) => (
          <small id="member-method-error" key={e.key}>
            {e.message}
          </small>
        ))}
      {draft.method === 'is2502-method-a' && (
        <label>
          {t.factor}
          <select
            id="member-factor"
            aria-invalid={errors.some((e) => e.key === 'factor') || undefined}
            aria-describedby={
              errors.some((e) => e.key === 'factor') ? 'member-factor-error' : undefined
            }
            required
            value={draft.factor}
            onChange={(e) => change({ factor: e.currentTarget.value })}
          >
            <option value="">{t.choose}</option>
            {['2', '3', '4', '6'].map((factor) => (
              <option key={factor}>{factor}</option>
            ))}
          </select>
        </label>
      )}
      {errors
        .filter((e) => e.key === 'factor')
        .map((e) => (
          <small id="member-factor-error" key={e.key}>
            {e.message}
          </small>
        ))}
      {memberFields(draft.type, draft.method).map((field) => (
        <MemberFieldInput
          key={field.key}
          field={field}
          value={draft.values[field.key] ?? ''}
          errors={errors}
          warnings={warnings}
          onChange={(value) => change({ values: { ...draft.values, [field.key]: value } })}
        />
      ))}
    </fieldset>
  );
}
