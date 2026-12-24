import type { PaidVia, PartPayment } from '@mangotools/runtime';
import { useId, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { useBackLayer } from '../useBackLayer.ts';
import { paise, rupees } from './contract.ts';
import { materialName } from './materialNames.ts';
import page from './ownerPage.module.css';
import { PAID_VIA, paymentStrings as ps } from './paymentStrings.ts';
import { useSay } from './SavedNotice.tsx';
import { dueAfter, money, savedLine } from './savedLine.ts';
import { type Shop, splitShop } from './shopPayment.ts';
import { formatInr, formatTableDate, localTodayIso } from './siteFormat.ts';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { useFieldError } from './useFieldError.ts';

export type NewPayment = PartPayment & { reason: string };

interface Limits {
  shop?: Shop;
  shopDue?: bigint | undefined;
  /** What is still to pay, in paise. */
  remaining: bigint;
  /** The bill date. Money cannot be paid against a bill that did not exist. */
  notBefore?: string | undefined;
  needsReason?: boolean | undefined;
}

type Box = 'amount' | 'date' | 'reason';

function problem(draft: NewPayment, limits: Limits, lang: SiteLanguage): [Box, string] | null {
  const amount = paise(draft.amount);
  if (!amount) return ['amount', ps.badAmount[lang]];
  if (amount > limits.remaining)
    return ['amount', `${ps.tooMuch[lang]} ${formatInr(rupees(limits.remaining))}`];
  if (draft.date > localTodayIso()) return ['date', ms.futureDateError[lang]];
  const last = limits.shop && splitShop(limits.shop, amount)?.at(-1)?.bill.date;
  if ((last && draft.date < last) || (limits.notBefore && draft.date < limits.notBefore))
    return ['date', ps.beforeBill[lang]];
  if (limits.needsReason && !draft.reason.trim()) return ['reason', ps.needReason[lang]];
  return null;
}

function preview(shop: Shop, input: string, lang: SiteLanguage) {
  const parts = splitShop(shop, paise(input) ?? 0n);
  if (!parts) return null;
  return (
    <p class={page.wide} aria-live="polite" data-shop-split="">
      {parts
        .map(({ bill, amount }) =>
          [formatTableDate(bill.date, lang), materialName(bill.material, lang), money(amount)].join(
            ' ',
          ),
        )
        .join(' · ')}
    </p>
  );
}

function balance(lang: SiteLanguage, limits: Limits, amount: bigint) {
  const left = limits.remaining - amount;
  if (limits.shopDue === undefined) return dueAfter(lang, left);
  return [
    ps.billLeft[lang],
    money(left),
    '·',
    ps.shopTotal[lang],
    money(limits.shopDue - amount),
  ].join(' ');
}

const VIA_IDS = Object.keys(PAID_VIA) as PaidVia[];

/** An early payment is rarely the full amount, so nothing is filled in for it. */
function blank({ remaining, needsReason }: Limits): NewPayment {
  return {
    id: '',
    date: localTodayIso(),
    amount: remaining > 0n && !needsReason ? rupees(remaining).replace(/\.00$/, '') : '',
    paidVia: 'cash',
    receivedBy: '',
    reference: '',
    reason: '',
  };
}

/** One dated payment with its proof. Used for shops, expenses, the contractor and extra work. */
export function PaymentForm({
  lang,
  busy,
  onPay,
  onClose,
  what,
  ...limits
}: Limits & {
  /** Who or what is being paid, for the saved line. */
  what: string;
  lang: SiteLanguage;
  busy: boolean;
  onPay: (payment: NewPayment) => Promise<void>;
  onClose?: () => void;
}) {
  useBackLayer(Boolean(onClose), () => onClose?.());
  const uid = useId();
  const [draft, setDraft] = useState(() => blank(limits));
  const errors = useFieldError<Box>(uid);
  const say = useSay();
  const patch = (next: Partial<NewPayment>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    errors.clear();
  };
  const text = (key: 'receivedBy' | 'reference' | 'reason') => (
    <Field
      id={`${uid}-${key}`}
      label={ps[key][lang]}
      error={key === 'reason' ? errors.of('reason') : null}
    >
      <TextInput
        id={`${uid}-${key}`}
        value={draft[key] ?? ''}
        maxLength={300}
        onValue={(v) => patch({ [key]: v })}
      />
    </Field>
  );
  const submit = async (event: Event) => {
    event.preventDefault();
    const issue = problem(draft, limits, lang);
    if (issue) return errors.fail(...issue);
    try {
      const amount = paise(draft.amount) ?? 0n;
      await onPay({ ...draft, id: crypto.randomUUID() });
      const line = savedLine(lang, what, draft.amount);
      say(`${line}. ${balance(lang, limits, amount)}`);
      onClose?.();
    } catch {
      errors.fail('amount', ps.saveFailed[lang]);
    }
  };
  return (
    <form class={page.form} onSubmit={(event) => void submit(event)} data-payment-form="">
      <Field id={`${uid}-amount`} label={ps.amount[lang]} error={errors.of('amount')}>
        <NumberField
          id={`${uid}-amount`}
          prefix="₹"
          value={draft.amount}
          onValue={(v) => patch({ amount: v })}
        />
      </Field>
      <Field id={`${uid}-date`} label={ps.date[lang]} error={errors.of('date')}>
        <input
          id={`${uid}-date`}
          type="date"
          class={css.dateInput}
          max={localTodayIso()}
          value={draft.date}
          onInput={(e) => e.currentTarget.value && patch({ date: e.currentTarget.value })}
        />
      </Field>
      <Field id={`${uid}-via`} label={ps.via[lang]}>
        <Select
          id={`${uid}-via`}
          value={draft.paidVia ?? 'cash'}
          options={VIA_IDS.map((id) => ({ value: id, label: PAID_VIA[id][lang] }))}
          onValue={(v) => patch({ paidVia: v as PaidVia })}
        />
      </Field>
      {limits.shop && preview(limits.shop, draft.amount, lang)}
      {text('receivedBy')}
      <div class={page.wide}>{text('reference')}</div>
      {limits.needsReason && <div class={page.wide}>{text('reason')}</div>}
      <div class={`${page.actions} ${page.wide}`}>
        <Button type="submit" size="sm" variant="primary" disabled={busy}>
          {ps.save[lang]}
        </Button>
        {onClose && (
          <Button size="sm" variant="ghost" onClick={onClose}>
            {ms.cancelBtn[lang]}
          </Button>
        )}
      </div>
    </form>
  );
}
