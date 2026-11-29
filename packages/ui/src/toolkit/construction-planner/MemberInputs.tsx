import type { MemberDraft } from './memberDraft.ts';
import styles from './memberEditor.module.css';
import { memberFields } from './memberFields.ts';
import { memberStrings as t } from './memberStrings.ts';
import type { MemberType } from './types.ts';

interface Props {
  draft: MemberDraft;
  setDraft: (draft: MemberDraft) => void;
  disabled: boolean;
}
export function MemberInputs({ draft, setDraft, disabled }: Props) {
  const change = (patch: Partial<MemberDraft>) =>
    setDraft({ ...draft, ...patch, confirmed: false });
  return (
    <fieldset disabled={disabled} class={styles.inputs}>
      <label>
        {t.label}
        <input
          required
          value={draft.label}
          onInput={(e) => change({ label: e.currentTarget.value })}
        />
      </label>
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
          required
          value={draft.method}
          onChange={(e) => change({ method: e.currentTarget.value })}
        >
          <option value="">{t.choose}</option>
          <option value="is2502-method-a">{t.methodA}</option>
          <option value="site-practice-method-b">{t.methodB}</option>
        </select>
      </label>
      {draft.method === 'is2502-method-a' && (
        <label>
          {t.factor}
          <select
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
      {memberFields(draft.type, draft.method).map((field) => (
        <label key={field.key} htmlFor={`member-${field.key}`}>
          {t[field.key]}
          {field.kind === 'angle' ? (
            <select
              id={`member-${field.key}`}
              required
              value={draft.values[field.key] ?? ''}
              onChange={(e) =>
                change({ values: { ...draft.values, [field.key]: e.currentTarget.value } })
              }
            >
              <option value="">{t.choose}</option>
              {['90', '135', '180'].map((angle) => (
                <option key={angle}>{angle}</option>
              ))}
            </select>
          ) : (
            <input
              id={`member-${field.key}`}
              required={!field.optional}
              type={field.kind === 'text' ? 'text' : 'number'}
              step="any"
              value={draft.values[field.key] ?? ''}
              onInput={(e) =>
                change({ values: { ...draft.values, [field.key]: e.currentTarget.value } })
              }
            />
          )}
        </label>
      ))}
    </fieldset>
  );
}
