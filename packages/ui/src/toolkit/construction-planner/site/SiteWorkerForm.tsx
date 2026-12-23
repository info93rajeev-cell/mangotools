import type { SiteWorker } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, TextInput } from '../../../primitives/inputs.tsx';
import { isValidMoney } from './labourActions.ts';
import { plainNumber } from './moneyInput.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';

interface SiteWorkerFormProps {
  initial?: SiteWorker;
  lang: SiteLanguage;
  busy: boolean;
  onCancel: () => void;
  onSave: (draft: {
    id?: string;
    name: string;
    trade: string;
    dailyWage: string;
    phone?: string;
    fixPastDays?: boolean;
  }) => void;
  /** True when attendance is already marked, so a new wage may be a correction. */
  hasDays?: boolean;
}

function HighWageConfirm({
  dailyWage,
  checked,
  lang,
  onToggle,
}: {
  dailyWage: string;
  checked: boolean;
  lang: SiteLanguage;
  onToggle: (v: boolean) => void;
}) {
  return (
    <label class={css.highWageConfirm}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onToggle(e.currentTarget.checked)}
      />
      <span>
        {lb.highWageConfirmPrefix[lang]}
        {dailyWage}
        {lb.highWageConfirmSuffix[lang]}
      </span>
    </label>
  );
}

/** A raise and a typing mistake need opposite treatment of the days already marked. */
function WageChangeReason(props: {
  fix: boolean;
  lang: SiteLanguage;
  onPick: (fix: boolean) => void;
}) {
  const { lang } = props;
  return (
    <fieldset class={css.fieldsetReset}>
      <legend class={css.stageMetaLabel}>{lb.wageChangeAsk[lang]}</legend>
      {[false, true].map((fix) => (
        <label key={String(fix)} class={css.highWageConfirm}>
          <input
            type="radio"
            name="wage-change"
            checked={props.fix === fix}
            onChange={() => props.onPick(fix)}
          />
          <span>{(fix ? lb.wageMistake : lb.wageRaise)[lang]}</span>
        </label>
      ))}
    </fieldset>
  );
}

function TradePicker({
  trade,
  lang,
  onPick,
}: {
  trade: string;
  lang: SiteLanguage;
  onPick: (t: string) => void;
}) {
  return (
    <div class={css.stageSectionBlock}>
      <div class={css.unitButtons}>
        {lb.trades.map((tr) => (
          <button
            key={tr.en}
            type="button"
            class={css.unitBtn}
            aria-pressed={trade === tr[lang]}
            onClick={() => onPick(tr[lang])}
          >
            {tr[lang]}
          </button>
        ))}
      </div>
      <Field id="cp-worker-trade" label={lb.workerTradeLabel[lang]}>
        <TextInput id="cp-worker-trade" value={trade} onValue={onPick} />
      </Field>
    </div>
  );
}

export function SiteWorkerForm({
  initial,
  hasDays,
  lang,
  busy,
  onCancel,
  onSave,
}: SiteWorkerFormProps) {
  const [fixPastDays, setFixPastDays] = useState(false);
  const [name, setName] = useState(initial?.name ?? '');
  const [trade, setTrade] = useState(initial?.trade ?? lb.trades[0][lang]);
  const [dailyWage, setDailyWage] = useState(initial?.dailyWage ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [highWageConfirmed, setHighWageConfirmed] = useState(false);
  const [error, setError] = useState('');
  const isHighWage = isValidMoney(dailyWage) && Number(plainNumber(dailyWage)) > 5000;
  const wageChanged = hasDays && plainNumber(dailyWage) !== initial?.dailyWage;

  const handleSubmit = (event: Event) => {
    event.preventDefault();
    if (!name.trim() || !isValidMoney(dailyWage)) {
      setError(lb.workerValidationError[lang]);
      return;
    }
    if (isHighWage && !highWageConfirmed) {
      setError(lb.highWageWarning[lang]);
      return;
    }
    setError('');
    onSave({
      ...(initial ? { id: initial.id } : {}),
      name,
      trade: trade.trim() || lb.trades[1][lang],
      dailyWage,
      ...(wageChanged && fixPastDays ? { fixPastDays } : {}),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
    });
  };

  return (
    <form class={css.formCard} onSubmit={handleSubmit}>
      <h3 class={css.stageSubheading}>
        {initial ? lb.editWorkerBtn[lang] : lb.addWorkerBtn[lang]}
      </h3>
      <Field id="cp-worker-name" label={lb.workerNameLabel[lang]}>
        <TextInput
          id="cp-worker-name"
          value={name}
          onValue={(v) => {
            setName(v);
            if (error) setError('');
          }}
        />
      </Field>
      <TradePicker trade={trade} lang={lang} onPick={setTrade} />
      <div class={css.stageInputsGrid}>
        <Field id="cp-worker-wage" label={lb.workerWageLabel[lang]}>
          <NumberField
            id="cp-worker-wage"
            prefix="₹"
            value={dailyWage}
            placeholder="900"
            onValue={(v) => {
              setDailyWage(v);
              setHighWageConfirmed(false);
              if (error) setError('');
            }}
          />
        </Field>
        <Field id="cp-worker-phone" label={lb.workerPhoneLabel[lang]}>
          <TextInput id="cp-worker-phone" type="tel" value={phone} onValue={setPhone} />
        </Field>
      </div>
      {wageChanged && <WageChangeReason fix={fixPastDays} lang={lang} onPick={setFixPastDays} />}
      {isHighWage && (
        <HighWageConfirm
          dailyWage={dailyWage}
          checked={highWageConfirmed}
          lang={lang}
          onToggle={(v) => {
            setHighWageConfirmed(v);
            if (error) setError('');
          }}
        />
      )}
      {error && (
        <InlineAlert tone="danger" role="alert">
          <p>{error}</p>
        </InlineAlert>
      )}
      <div class={css.stageActionsRow}>
        <Button type="submit" variant="primary" class={css.primaryCta} disabled={busy}>
          {lb.saveWorkerBtn[lang]}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={onCancel}>
          {s.cancelWizardBtn[lang]}
        </Button>
      </div>
    </form>
  );
}
