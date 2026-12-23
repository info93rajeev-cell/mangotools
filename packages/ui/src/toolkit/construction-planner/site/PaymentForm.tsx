import type { PaidVia, PartPayment } from '@mangotools/runtime';
import { useId, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { paise, rupees } from './contract.ts';
import page from './ownerPage.module.css';
import { PAID_VIA, paymentStrings as ps } from './paymentStrings.ts';
import { formatInr, localTodayIso } from './siteFormat.ts';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';

export type NewPayment = PartPayment & { reason: string };

interface Limits {
  /** What is still to pay, in paise. */
  remaining: bigint;
  /** The bill date. Money cannot be paid against a bill that did not exist. */
  notBefore?: string | undefined;
  needsReason?: boolean | undefined;
}

function problem(draft: NewPayment, limits: Limits, lang: SiteLanguage): string {
  const amount = paise(draft.amount);
  if (!amount) return ps.badAmount[lang];
  if (amount > limits.remaining)
    return `${ps.tooMuch[lang]} ${formatInr(rupees(limits.remaining))}`;
  if (draft.date > localTodayIso()) return ms.futureDateError[lang];
  if (limits.notBefore && draft.date < limits.notBefore) return ps.beforeBill[lang];
  if (limits.needsReason && !draft.reason.trim()) return ps.needReason[lang];
  return '';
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
  ...limits
}: Limits & {
  lang: SiteLanguage;
  busy: boolean;
  onPay: (payment: NewPayment) => Promise<void>;
  onClose?: () => void;
}) {
  const uid = useId();
  const [draft, setDraft] = useState(() => blank(limits));
  const [error, setError] = useState('');
  const patch = (next: Partial<NewPayment>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    setError('');
  };
  const text = (key: 'receivedBy' | 'reference' | 'reason') => (
    <Field id={`${uid}-${key}`} label={ps[key][lang]}>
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
    if (issue) return setError(issue);
    try {
      await onPay({ ...draft, id: crypto.randomUUID() });
      onClose?.();
    } catch {
      setError(ps.saveFailed[lang]);
    }
  };
  return (
    <form class={page.form} onSubmit={(event) => void submit(event)} data-payment-form="">
      <Field id={`${uid}-amount`} label={ps.amount[lang]}>
        <NumberField
          id={`${uid}-amount`}
          prefix="₹"
          value={draft.amount}
          onValue={(v) => patch({ amount: v })}
        />
      </Field>
      <Field id={`${uid}-date`} label={ps.date[lang]}>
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
      {text('receivedBy')}
      <div class={page.wide}>{text('reference')}</div>
      {limits.needsReason && <div class={page.wide}>{text('reason')}</div>}
      {error && (
        <div class={page.wide}>
          <InlineAlert tone="danger" role="alert">
            <p>{error}</p>
          </InlineAlert>
        </div>
      )}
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
