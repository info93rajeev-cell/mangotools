import type { SiteRole } from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';
import css from './modelProgress.module.css';
import { partTestStrings as ts } from './partTestStrings.ts';
import { TEST_NUMBERS, type TestDraft, type TestKind } from './partTests.ts';

interface Props {
  kind: TestKind;
  draft: TestDraft;
  lang: SiteLanguage;
  role: SiteRole;
  onChange: (draft: TestDraft) => void;
}
type Answer = 'passed' | 'earthJoined' | 'rccbTripped';

/** Yes and no as two buttons. "Leak found" is asked the other way round from "passed". */
function YesNo({ field, ask, ...p }: Props & { field: Answer; ask: string }) {
  const leak = field === 'passed' && (p.kind === 'supply' || p.kind === 'drain');
  const option = (yes: boolean) => {
    const value = yes === leak ? 'no' : 'yes';
    return (
      <button
        type="button"
        class={css.pillBtn}
        aria-pressed={p.draft[field] === value}
        onClick={() => p.onChange({ ...p.draft, [field]: value })}
      >
        {(yes ? ts.yes : ts.no)[p.lang]}
      </button>
    );
  };
  return (
    <fieldset class={css.answer} data-test-answer={field}>
      <legend>{ask}</legend>
      {option(true)}
      {option(false)}
    </fieldset>
  );
}

function Numbers(p: Props) {
  return (
    <>
      <div class={css.twoCols}>
        {TEST_NUMBERS[p.kind].map((key) => (
          <label key={key} class={css.fieldLabel}>
            {ts[key][p.lang]}
            <input
              class={css.input}
              type="text"
              inputMode="decimal"
              value={p.draft[key]}
              onInput={(e) => p.onChange({ ...p.draft, [key]: e.currentTarget.value })}
            />
          </label>
        ))}
      </div>
      {p.kind === 'supply' && <p class={css.soft}>{ts.pressureHint[p.lang]}</p>}
      {p.kind === 'earth' && <p class={css.soft}>{ts.earthOhmHint[p.lang]}</p>}
    </>
  );
}

/** The owner answers one question. The engineer also sees the readings and safety answers. */
export function PartTestFields(p: Props) {
  const wet = p.kind === 'supply' || p.kind === 'drain';
  const engineer = p.role === 'engineer';
  return (
    <section class={css.specBox} data-part-test={p.kind}>
      <strong>{ts.heading[p.lang]}</strong>
      <YesNo {...p} field="passed" ask={(wet ? ts.leakAsk : ts.passAsk)[p.lang]} />
      {engineer && p.kind === 'circuit' && (
        <>
          <YesNo {...p} field="earthJoined" ask={`${ts.earthJoined[p.lang]}?`} />
          <YesNo {...p} field="rccbTripped" ask={`${ts.rccbTripped[p.lang]}?`} />
        </>
      )}
      {engineer ? (
        <Numbers {...p} />
      ) : (
        <details>
          <summary>{ts.numbers[p.lang]}</summary>
          <Numbers {...p} />
        </details>
      )}
    </section>
  );
}
