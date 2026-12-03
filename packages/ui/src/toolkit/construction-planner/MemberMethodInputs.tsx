import type { MemberDraft } from './memberDraft.ts';
import { memberStrings as t } from './memberStrings.ts';
import type { MemberNotice } from './memberValidation.ts';

interface Props {
  draft: MemberDraft;
  change: (patch: Partial<MemberDraft>) => void;
  errors: MemberNotice[];
}
export function MemberMethodInputs({ draft, change, errors }: Props) {
  return (
    <>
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
    </>
  );
}
