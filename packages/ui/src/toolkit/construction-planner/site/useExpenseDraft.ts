import { useState } from 'preact/hooks';
import { expenseDraft, saveExpense } from './entryEdit.ts';
import type { ExpenseDraft, ExpenseField } from './materialsMoneyActions.ts';
import { paymentStrings as ps } from './paymentStrings.ts';
import { useSay } from './SavedNotice.tsx';
import type { ExpenseFormProps } from './SiteExpenseForm.tsx';
import { savedLine } from './savedLine.ts';
import { useFieldError } from './useFieldError.ts';
import { useFormDraft } from './useFormDraft.ts';

export function useExpenseDraft(props: ExpenseFormProps) {
  const { site, todayIso, lang, initial, preset, onUpdateSite, onClose, id = 'cp-exp' } = props;
  const typed = useFormDraft(props.draftId, expenseDraft(initial, todayIso, preset));
  const draft = typed.values;
  const [wageAsked, setWageAsked] = useState(false);
  const errors = useFieldError<ExpenseField>(id);
  const say = useSay();

  const patch = (next: Partial<ExpenseDraft>) => {
    typed.change(next);
    setWageAsked(false);
    errors.clear();
  };

  const submit = async () => {
    setWageAsked(false);
    const result = saveExpense(site, draft, initial, lang);
    if (!result.next) return errors.fail(result.field, result.error);
    try {
      await onUpdateSite((prev) => saveExpense(prev, draft, initial, lang).next ?? prev);
    } catch {
      return errors.fail('amount', ps.saveFailed[lang]);
    }
    say(savedLine(lang, draft.description.trim(), draft.amount));
    typed.clear();
    onClose?.();
  };

  const askWage = () => setWageAsked(true);
  return {
    id,
    typed: {
      restored: typed.restored,
      clear: () => {
        typed.clear();
        errors.clear();
        setWageAsked(false);
      },
    },
    draft,
    patch,
    errors,
    submit,
    askWage,
    wageAsked,
  };
}
