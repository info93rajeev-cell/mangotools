import type { SiteWorker } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { useBackLayer } from '../useBackLayer.ts';
import { DraftNote } from './DraftNote.tsx';
import { isValidMoney } from './labourActions.ts';
import { plainNumber } from './moneyInput.ts';
import { paymentStrings as ps } from './paymentStrings.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { useFieldError } from './useFieldError.ts';
import { useFormDraft } from './useFormDraft.ts';
import {
  type Box,
  HighWageBlock,
  isNewTwin,
  NameField,
  TradePicker,
  WageAndPhone,
  WageChangeReason,
  WorkerFormButtons,
  workerDraft,
  workerProblem,
} from './workerFormParts.tsx';

export interface SiteWorkerFormProps {
  draftId: string;
  initial?: SiteWorker;
  lang: SiteLanguage;
  busy: boolean;
  onCancel: () => void;
  onSave: (
    draft: {
      id?: string;
      name: string;
      trade: string;
      dailyWage: string;
      phone?: string;
      fixPastDays?: boolean;
    },
    /** True for "save and add next": the form stays open. */
    another: boolean,
  ) => Promise<void>;
  /** Everyone already noted, to catch a second worker of the same name. */
  workers: readonly SiteWorker[];
  /** True when attendance is already marked, so a new wage may be a correction. */
  hasDays?: boolean;
}

type WorkerFormState = Pick<
  SiteWorkerFormProps,
  'draftId' | 'initial' | 'hasDays' | 'lang' | 'onSave' | 'workers'
>;

function useWorkerForm({ draftId, initial, hasDays, lang, onSave, workers }: WorkerFormState) {
  const typed = useFormDraft(draftId, {
    name: initial?.name ?? '',
    trade: initial?.trade ?? lb.trades[0][lang],
    dailyWage: initial?.dailyWage ?? '',
    phone: initial?.phone ?? '',
    fixPastDays: false,
  });
  const { name, trade, dailyWage, phone, fixPastDays } = typed.values;
  const [highWageConfirmed, setHighWageConfirmed] = useState(false);
  const errors = useFieldError<Box>('cp-worker');
  const [askedName, setAskedName] = useState('');
  const isHighWage = isValidMoney(dailyWage) && Number(plainNumber(dailyWage)) > 5000;
  const wageChanged = hasDays && plainNumber(dailyWage) !== initial?.dailyWage;

  const submit = async (another: boolean) => {
    const problem = workerProblem({
      name,
      dailyWage,
      lang,
      twin: isNewTwin(workers, name, initial),
      askedTwin: askedName === name,
      highWage: isHighWage && !highWageConfirmed,
    });
    if (problem) {
      setAskedName(name);
      return errors.fail(...problem);
    }
    errors.clear();
    const data = { name, trade: trade.trim() || lb.trades[1][lang], dailyWage, phone };
    try {
      await onSave(workerDraft(data, initial?.id, Boolean(wageChanged && fixPastDays)), another);
    } catch {
      return errors.fail('name', ps.saveFailed[lang]);
    }
    typed.clearTo({ ...typed.values, name: '', phone: '' });
    if (!another) return;
    // The next one usually has the same trade and wage, so only the person is cleared.
    setHighWageConfirmed(false);
    setAskedName('');
    document.getElementById('cp-worker-name')?.focus();
  };

  return {
    ...typed.values,
    typed: {
      restored: typed.restored,
      clear: () => {
        typed.clear();
        errors.clear();
        setAskedName('');
        setHighWageConfirmed(false);
      },
    },
    setFixPastDays: (fixPastDays: boolean) => typed.change({ fixPastDays }),
    setName: (name: string) => typed.change({ name }),
    setTrade: (trade: string) => typed.change({ trade }),
    setDailyWage: (dailyWage: string) => typed.change({ dailyWage }),
    setPhone: (phone: string) => typed.change({ phone }),
    highWageConfirmed,
    setHighWageConfirmed,
    errors,
    isHighWage,
    wageChanged,
    submit,
  };
}

export function SiteWorkerForm({
  draftId,
  initial,
  hasDays,
  lang,
  busy,
  onCancel,
  onSave,
  workers,
}: SiteWorkerFormProps) {
  useBackLayer(true, onCancel);
  const w = useWorkerForm({ draftId, initial, hasDays, lang, onSave, workers });
  return (
    <form
      class={css.formCard}
      onSubmit={(event) => {
        event.preventDefault();
        w.submit(false);
      }}
    >
      <h3 class={css.stageSubheading}>{(initial ? lb.editWorkerBtn : lb.addWorkerBtn)[lang]}</h3>
      <DraftNote draft={w.typed} lang={lang} />
      <NameField
        lang={lang}
        name={w.name}
        error={w.errors.of('name')}
        onName={(v) => {
          w.setName(v);
          w.errors.clear();
        }}
      />
      <TradePicker trade={w.trade} lang={lang} onPick={w.setTrade} />
      <WageAndPhone
        lang={lang}
        dailyWage={w.dailyWage}
        phone={w.phone}
        error={w.errors.of('wage')}
        onPhone={w.setPhone}
        onWage={(v) => {
          w.setDailyWage(v);
          w.setHighWageConfirmed(false);
          w.errors.clear();
        }}
      />
      {w.wageChanged && (
        <WageChangeReason fix={w.fixPastDays} lang={lang} onPick={w.setFixPastDays} />
      )}
      <HighWageBlock
        show={w.isHighWage}
        dailyWage={w.dailyWage}
        checked={w.highWageConfirmed}
        lang={lang}
        error={w.errors.of('high')}
        onToggle={(v) => {
          w.setHighWageConfirmed(v);
          w.errors.clear();
        }}
      />
      <WorkerFormButtons
        initial={initial}
        lang={lang}
        busy={busy}
        onNext={() => w.submit(true)}
        onCancel={() => {
          w.typed.clear();
          onCancel();
        }}
      />
    </form>
  );
}
