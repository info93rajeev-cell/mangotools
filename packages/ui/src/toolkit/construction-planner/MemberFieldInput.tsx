import type { MemberField } from './memberFields.ts';
import { CONCRETE_GRADES, DIAMETERS, STEEL_GRADES } from './memberStrings.ts';
import type { MemberNotice } from './memberValidation.ts';
import { memberStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

interface Props {
  field: MemberField;
  value: string;
  onChange: (value: string) => void;
  errors: MemberNotice[];
  warnings: MemberNotice[];
  lang?: SiteLanguage;
}
export function MemberFieldInput({ field, value, onChange, errors, warnings, lang = 'en' }: Props) {
  const choices = fieldChoices(field);
  const legacy = choices.length > 0 && value !== '' && !choices.includes(value);
  const error = errors.find((notice) => notice.key === field.key)?.message;
  const warning = warnings.find((notice) => notice.key === field.key)?.message;
  const described =
    [error && `${field.key}-error`, (warning || legacy) && `${field.key}-review`]
      .filter(Boolean)
      .join(' ') || undefined;
  const labelText = memberStr(field.key, lang);
  const common = {
    id: `member-${field.key}`,
    required: !field.optional,
    'aria-label': labelText,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': described,
  };
  return (
    <label htmlFor={common.id}>
      {labelText}
      {choices.length ? (
        <select {...common} value={value} onChange={(e) => onChange(e.currentTarget.value)}>
          <option value="">{memberStr('choose', lang)}</option>
          {legacy && (
            <option value={value}>
              {memberStr('other', lang)} {value}
            </option>
          )}
          {choices.map((option) => (
            <option key={option} value={option}>
              {option.replace(/^Fe/, 'Fe ')}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...common}
          type={field.kind === 'text' ? 'text' : 'number'}
          step="any"
          value={value}
          onInput={(e) => onChange(e.currentTarget.value)}
        />
      )}
      {error && <small id={`${field.key}-error`}>{error}</small>}
      {(warning || legacy) && (
        <small id={`${field.key}-review`}>
          {warning} {legacy ? memberStr('legacyWarning', lang) : ''}
        </small>
      )}
    </label>
  );
}
function fieldChoices(field: MemberField): string[] {
  if (field.key === 'concreteGrade') return [...CONCRETE_GRADES];
  if (field.key === 'steelGrade') return [...STEEL_GRADES];
  if (field.key.endsWith('DiameterMm')) return [...DIAMETERS];
  return field.kind === 'angle' ? ['90', '135', '180'] : [];
}
