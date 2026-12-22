import type { MemberDraft } from './memberDraft.ts';
import type { MemberNotice } from './memberValidation.ts';
import { memberStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

interface Props {
  draft: MemberDraft;
  change: (patch: Partial<MemberDraft>) => void;
  errors: MemberNotice[];
  lang?: SiteLanguage;
}

export function MemberMethodInputs({ draft, change, errors, lang = 'en' }: Props) {
  return (
    <>
      <label>
        {memberStr('method', lang)}
        <select
          id="member-method"
          aria-invalid={errors.some((e) => e.key === 'method') || undefined}
          aria-describedby={
            errors.some((e) => e.key === 'method') ? 'member-method-error' : undefined
          }
          required
          value={draft.method}
          onChange={(e) =>
            change({ method: e.currentTarget.value, values: { ...draft.values, hangerEnds: '' } })
          }
        >
          <option value="">{memberStr('choose', lang)}</option>
          <option value="is2502-method-a">{memberStr('methodA', lang)}</option>
          <option value="site-practice-method-b">{memberStr('methodB', lang)}</option>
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
          {memberStr('factor', lang)}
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
            <option value="">{memberStr('choose', lang)}</option>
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
