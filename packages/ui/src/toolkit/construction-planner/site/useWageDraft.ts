import type { PaidVia, SiteManagement, WorkerPayment } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { paise } from './contract.ts';
import { addWorkerPaymentEntry, isValidMoney } from './labourActions.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { plainNumber } from './moneyInput.ts';
import { paymentStrings as ps } from './paymentStrings.ts';
import { useSay } from './SavedNotice.tsx';
import { dueAfter, savedLine } from './savedLine.ts';
import { localTodayIso } from './siteFormat.ts';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import { useFieldError } from './useFieldError.ts';
import { useFormDraft } from './useFormDraft.ts';
import type { WageFormProps } from './WagePaymentForm.tsx';

/** Above this an advance is asked about once more. */
const LARGE_PAYMENT = 50000;

export interface WageDraft {
  workerId: string;
  kind: 'wage' | 'advance';
  date: string;
  amount: string;
  note: string;
  paidVia: PaidVia;
}

function blank({ initial, workerId }: WageFormProps): WageDraft {
  return {
    workerId: initial?.workerId ?? workerId ?? '',
    kind: initial?.kind ?? 'wage',
    date: initial?.date ?? localTodayIso(),
    amount: initial?.amount ?? '',
    note: initial?.note ?? '',
    paidVia: initial?.paidVia ?? 'cash',
  };
}

/** Adds the payment, or puts the edited one in place of the old one. */
export function savePayment(
  site: SiteManagement,
  draft: WageDraft,
  old?: WorkerPayment,
): SiteManagement {
  if (!old) return addWorkerPaymentEntry(site, draft);
  const [row] = addWorkerPaymentEntry({ ...site, workerPayments: [] }, draft).workerPayments;
  if (!row) return site;
  const workerPayments = site.workerPayments.map((p) =>
    p.id === old.id ? { ...row, id: old.id } : p,
  );
  return { ...site, workerPayments };
}

type Box = 'worker' | 'amount' | 'date';

export function useWageDraft(props: WageFormProps) {
  const { site, summaries, lang, initial, onUpdateSite, onClose, id = 'cp-pay' } = props;
  const typed = useFormDraft(props.draftId, blank(props));
  const draft = typed.values;
  const [question, setQuestion] = useState<'over' | 'large' | null>(null);
  const [largeAsked, setLargeAsked] = useState('');
  const errors = useFieldError<Box>(id);
  const say = useSay();

  /** What the worker is owed, leaving out the payment being edited. */
  const dueOf = (workerId: string): bigint | null => {
    const row = summaries?.find((s) => s.workerId === workerId);
    if (!row) return null;
    const own = initial?.workerId === workerId ? (paise(initial.amount) ?? 0n) : 0n;
    const sign = row.balance.startsWith('-') ? -1n : 1n;
    return sign * (paise(row.balance.replace(/^-/, '')) ?? 0n) + own;
  };
  const patch = (next: Partial<WageDraft>) => {
    typed.change(next);
    setQuestion(null);
    errors.clear();
  };

  const save = async () => {
    setQuestion(null);
    const left = (dueOf(draft.workerId) ?? 0n) - (paise(draft.amount) ?? 0n);
    try {
      await onUpdateSite((prev) => savePayment(prev, draft, initial));
    } catch {
      return errors.fail('amount', ps.saveFailed[lang]);
    }
    const name = site.workers.find((w) => w.id === draft.workerId)?.name ?? '';
    say(`${savedLine(lang, name, plainNumber(draft.amount))}. ${dueAfter(lang, left)}`);
    typed.clearTo({ ...draft, workerId: props.workerId ?? '', amount: '', note: '' });
    onClose?.();
  };

  const submit = () => {
    if (!draft.workerId) return errors.fail('worker', mt.chooseWorker[lang]);
    if (!isValidMoney(draft.amount)) return errors.fail('amount', ps.badAmount[lang]);
    if (draft.date > localTodayIso()) return errors.fail('date', ms.futureDateError[lang]);
    const amount = paise(draft.amount) ?? 0n;
    const due = dueOf(draft.workerId) ?? 0n;
    if (draft.kind === 'wage' && amount > due) return setQuestion('over');
    const large = Number(plainNumber(draft.amount)) > LARGE_PAYMENT;
    if (large && largeAsked !== draft.amount) {
      setLargeAsked(draft.amount);
      return setQuestion('large');
    }
    void save();
  };

  const correct = () => {
    setQuestion(null);
    document.querySelector<HTMLElement>(`#${id} #${id}-amount`)?.focus();
  };
  return {
    id,
    typed: {
      restored: typed.restored,
      clear: () => {
        typed.clear();
        errors.clear();
        setQuestion(null);
        setLargeAsked('');
      },
    },
    draft,
    patch,
    errors,
    dueOf,
    question,
    save,
    submit,
    correct,
  };
}
