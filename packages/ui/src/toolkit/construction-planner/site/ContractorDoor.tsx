import { useState } from 'preact/hooks';
import { paymentState } from './contract.ts';
import { draftKey, unfinished } from './entryDrafts.ts';
import { extraState, hasAgreement, payable, payExtra, payStage } from './extraWork.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { PaymentForm } from './PaymentForm.tsx';
import { SiteExpenseForm } from './SiteExpenseForm.tsx';
import { money } from './savedLine.ts';
import { localTodayIso } from './siteFormat.ts';
import type { DoorProps } from './WhoPaid.tsx';

/** Every agreed stage or extra that can still be paid. */
function openItems({ site, onUpdateSite }: DoorProps) {
  const stages = (site.contractStages ?? []).map((term) => {
    const { remaining, due } = paymentState(site, term);
    return {
      id: term.id,
      name: term.name,
      left: payable(site, remaining),
      early: !due,
      notBefore: undefined as string | undefined,
      pay: (payment: Parameters<typeof payStage>[2]) =>
        onUpdateSite((prev) => payStage(prev, term.id, payment)),
    };
  });
  const extras = (site.extraWork ?? []).map((item) => ({
    id: item.id,
    name: item.change,
    left: payable(site, extraState(site, item).remaining),
    early: false,
    notBefore: item.decidedOn,
    pay: (payment: Parameters<typeof payExtra>[2]) =>
      onUpdateSite((prev) => payExtra(prev, item.id, payment)),
  }));
  return [...stages, ...extras].filter((item) => item.left > 0n);
}

/** The agreed stages first; money outside them is written as an advance. */
export function ContractorDoor(props: DoorProps & { onWorker: () => void; onClose: () => void }) {
  const { site, lang, busy } = props;
  const [chosen, setChosen] = useState(() =>
    unfinished(props.projectId, 'contractor') ? 'advance' : '',
  );
  const agreed = hasAgreement(site);
  const items = openItems(props);
  const item = items.find((i) => i.id === chosen);
  return (
    <>
      {agreed && (
        <section class={page.card}>
          <div class={page.chips}>
            {items.map((i) => (
              <button
                key={i.id}
                type="button"
                aria-pressed={chosen === i.id}
                onClick={() => setChosen(i.id)}
              >
                {i.name} · {mt.due[lang]} {money(i.left)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={chosen === 'advance'}
              onClick={() => setChosen('advance')}
            >
              {mt.advanceNoStage[lang]}
            </button>
          </div>
          {item && (
            <PaymentForm
              key={item.id}
              lang={lang}
              busy={busy}
              what={item.name}
              remaining={item.left}
              needsReason={item.early}
              notBefore={item.notBefore}
              onPay={item.pay}
            />
          )}
        </section>
      )}
      {(!agreed || chosen === 'advance') && (
        <SiteExpenseForm
          draftId={draftKey(props.projectId, 'contractor')}
          {...props}
          todayIso={localTodayIso()}
          preset={{ category: 'contractor', ...(agreed && { target: 'advance' }) }}
        />
      )}
    </>
  );
}
