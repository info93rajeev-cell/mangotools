import type { MaterialMovement, PaymentProof, SiteExpense } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { type BillList, billState, payBill, removeBillPayment } from './billPayments.ts';
import { ConfirmRemove } from './ConfirmRemove.tsx';
import type { ContractProps } from './ContractPanel.tsx';
import { rupees } from './contract.ts';
import { materialName } from './materialNames.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { PaymentForm } from './PaymentForm.tsx';
import { PAID_VIA, paymentStrings as ps } from './paymentStrings.ts';
import { useSay } from './SavedNotice.tsx';
import { formatInr, formatSiteDate } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';

export function proofText(proof: PaymentProof, lang: SiteLanguage): string {
  return [proof.paidVia && PAID_VIA[proof.paidVia][lang], proof.receivedBy, proof.reference]
    .filter(Boolean)
    .join(' · ');
}

interface Props extends Pick<ContractProps, 'lang' | 'busy' | 'onUpdateSite'> {
  shopDue?: bigint | undefined;
  list: BillList;
  bill: MaterialMovement | SiteExpense;
}

/** What is left on a bill, each later payment, and the way to pay the rest. */
export function BillPayments({ shopDue, list, bill, lang, busy, onUpdateSite }: Props) {
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);
  const say = useSay();
  if (!bill.amount) return null;
  const { remaining } = billState(bill);
  const parts = bill.payments ?? [];
  const going = parts.find((part) => part.id === asked);
  const name =
    'material' in bill
      ? [bill.supplier, materialName(bill.material, lang), formatSiteDate(bill.date, lang)]
          .filter(Boolean)
          .join(' · ')
      : bill.description;
  if (remaining <= 0n && !parts.length) return null;
  return (
    <div class={page.billPay}>
      {parts.map((part) => (
        <p key={part.id} class={page.muted}>
          ✓ {formatSiteDate(part.date, lang)} · {formatInr(part.amount)}
          {proofText(part, lang) && ` · ${proofText(part, lang)}`}
          <button
            type="button"
            class={page.iconBtn}
            aria-label={`${ps.removePayment[lang]}: ${formatInr(part.amount)}`}
            onClick={() => setAsked(part.id)}
          >
            <Icon name="x" />
          </button>
        </p>
      ))}
      {going && (
        <ConfirmRemove
          lang={lang}
          busy={busy}
          what={`${formatInr(going.amount)}, ${formatSiteDate(going.date, lang)}`}
          onCancel={() => setAsked(null)}
          onConfirm={() => {
            setAsked(null);
            void onUpdateSite((prev) => removeBillPayment(prev, list, bill.id, going.id)).then(() =>
              say(`${mt.deleted[lang]}: ${formatInr(going.amount)}`, () => {
                void onUpdateSite((prev) => payBill(prev, list, bill.id, going));
              }),
            );
          }}
        />
      )}
      {remaining > 0n && !open && (
        <p class={page.payLine}>
          <strong>
            {ps.left[lang]} {formatInr(rupees(remaining))}
          </strong>
          <Button size="sm" disabled={busy} onClick={() => setOpen(true)}>
            {ps.payRest[lang]}
          </Button>
        </p>
      )}
      {open && (
        <PaymentForm
          lang={lang}
          busy={busy}
          remaining={remaining}
          what={name}
          shopDue={shopDue}
          notBefore={bill.date}
          onClose={() => setOpen(false)}
          onPay={({ reason: _, ...part }) =>
            onUpdateSite((prev) => payBill(prev, list, bill.id, part))
          }
        />
      )}
    </div>
  );
}
