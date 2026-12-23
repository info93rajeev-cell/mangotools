import type { SiteManagement } from '@mangotools/runtime';
import { Field } from '../../../primitives/Field.tsx';
import { Select, TextInput } from '../../../primitives/inputs.tsx';
import { paymentState } from './contract.ts';
import { payable } from './extraWork.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { paymentStrings as ps } from './paymentStrings.ts';
import { money } from './savedLine.ts';
import type { SiteLanguage } from './siteStrings.ts';
import type { useExpenseDraft } from './useExpenseDraft.ts';

/** Contractor money must say which agreed stage it is for, or that it is an advance. */
export function TargetFields({
  site,
  lang,
  form,
}: {
  site: SiteManagement;
  lang: SiteLanguage;
  form: ReturnType<typeof useExpenseDraft>;
}) {
  const { id, draft, patch, errors } = form;
  const terms = (site.contractStages ?? []).map((term) => {
    const { remaining, due } = paymentState(site, term);
    return { term, due, left: payable(site, remaining) };
  });
  const chosen = terms.find((t) => t.term.id === draft.target);
  const options = [
    { value: '', label: mt.chooseStage[lang] },
    ...terms
      .filter((t) => t.left > 0n)
      .map((t) => ({
        value: t.term.id,
        label: `${t.term.name} · ${ps.left[lang]} ${money(t.left)}`,
      })),
    { value: 'advance', label: mt.advanceNoStage[lang] },
  ];
  return (
    <>
      <div class={page.wide}>
        <Field id={`${id}-target`} label={mt.whichStage[lang]} error={errors.of('target')}>
          <Select
            id={`${id}-target`}
            value={draft.target ?? ''}
            options={options}
            onValue={(v) => patch({ target: v })}
          />
        </Field>
      </div>
      {chosen && !chosen.due && (
        <div class={page.wide}>
          <Field id={`${id}-reason`} label={ps.reason[lang]} error={errors.of('reason')}>
            <TextInput
              id={`${id}-reason`}
              value={draft.reason ?? ''}
              maxLength={300}
              onValue={(v) => patch({ reason: v })}
            />
          </Field>
        </div>
      )}
    </>
  );
}
