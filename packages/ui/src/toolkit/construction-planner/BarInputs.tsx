import { fixedLink, groups, missingChoice } from './barInputs.ts';
import { type BarKey, barText } from './barStrings.ts';
import type { MemberDraft, MemberInput } from './memberDraft.ts';
import styles from './memberEditor.module.css';
import { memberStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

interface Props {
  draft: MemberDraft;
  change: (d: MemberDraft) => void;
  members: MemberInput[];
  lang: SiteLanguage;
  busy: boolean;
  error?: string;
}
type ChoiceProps = {
  draft: MemberDraft;
  lang: SiteLanguage;
  set: (key: string, value: string) => void;
};
function Choice({
  draft,
  lang,
  set,
  id,
  slab,
  method,
  mark,
}: ChoiceProps & { id: string; slab: boolean; method: string; mark?: string }) {
  const options: BarKey[] = slab
    ? ['length', 'width']
    : method === 'is2502-method-a'
      ? ['straight']
      : ['straight', 'l-both', 'u-both'];
  return (
    <label>
      {mark && (
        <strong>
          {mark} · {barText(slab ? 'confirm' : 'ends', lang)}
        </strong>
      )}
      {barText(slab ? 'direction' : 'ends', lang)}
      <select
        required
        value={draft.values[id] ?? ''}
        onChange={(e) => set(id, e.currentTarget.value)}
      >
        <option value="">{barText('none', lang)}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {barText(o, lang)}
          </option>
        ))}
      </select>
    </label>
  );
}

function LapFields({ draft, lang, set }: ChoiceProps) {
  return (
    <details
      style={{ gridColumn: '1 / -1' }}
      open={groups[draft.type].some((g) => !!draft.values[g + 'Count']) || undefined}
    >
      <summary>{barText('laps', lang)}</summary>
      {groups[draft.type].map((g) => (
        <div key={g} class={styles.inputs}>
          {(['Count', 'Length'] as const).map((unit) => (
            <label key={unit}>
              {barText(g, lang)} · {barText(unit === 'Count' ? 'lapCount' : 'lapLength', lang)}
              <input
                type="number"
                min="0"
                step={unit === 'Count' ? 1 : 'any'}
                value={draft.values[g + unit] ?? ''}
                onInput={(e) => set(g + unit, e.currentTarget.value)}
              />
            </label>
          ))}
        </div>
      ))}
    </details>
  );
}
function DrawingAngle({ draft, lang, set }: ChoiceProps) {
  const key = draft.type === 'column' ? 'tieHookAngle' : 'stirrupHookAngle';
  return (
    <div style={{ gridColumn: '1 / -1' }}>
      <p>{barText('hook', lang)}</p>
      <label>
        {barText('angle', lang)}
        <select
          aria-label={memberStr(key, lang)}
          required
          value={draft.values[key] ?? ''}
          onChange={(e) => set(key, e.currentTarget.value)}
        >
          <option value="">{barText('none', lang)}</option>
          {[90, 135, 180].map((n) => (
            <option key={n} value={n}>
              {n}°
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
export function BarInputs({ draft, lang, change, members, busy, error }: Props) {
  const set = (key: string, value: string) =>
    change({ ...draft, values: { ...draft.values, [key]: value }, confirmed: false });
  const common = { draft, lang, set };
  const slab = draft.type === 'slab';
  return (
    <fieldset class={styles.inputs} id="member-bar-review" tabIndex={-1} disabled={busy}>
      {(slab || draft.type === 'beam') && (
        <Choice
          {...common}
          id={slab ? 'mainBarsRunAlong' : 'hangerEnds'}
          slab={slab}
          method={draft.method}
        />
      )}
      {fixedLink(draft) && <DrawingAngle {...common} />}
      <label>
        {barText('query', lang)}
        <input
          maxLength={500}
          value={draft.query ?? ''}
          onInput={(e) => change({ ...draft, query: e.currentTarget.value, confirmed: false })}
        />
      </label>
      <LapFields {...common} />
      {members
        .filter((m) => m.id !== draft.id && missingChoice(m))
        .map((m) => (
          <Choice
            {...common}
            key={m.id}
            id={'legacy:' + m.id}
            slab={m.memberType === 'slab'}
            method={m.cuttingMethod.value}
            mark={m.label}
          />
        ))}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
