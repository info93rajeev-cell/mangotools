import type { SiteWorker } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, TextInput } from '../../../primitives/inputs.tsx';
import { sameName } from './entryEdit.ts';
import { isValidMoney } from './labourActions.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import type { SiteWorkerFormProps } from './SiteWorkerForm.tsx';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';

export function HighWageConfirm({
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
export function WageChangeReason(props: {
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

export function TradePicker({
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

/** An unchanged name of the worker being edited is not asked about. */
export const isNewTwin = (workers: readonly SiteWorker[], name: string, initial?: SiteWorker) =>
  name.trim() !== initial?.name && sameName(workers, name, initial?.id);

export type Box = 'name' | 'wage' | 'high';

/** The first thing wrong, with the box it belongs to. A second same name is asked once. */
export function workerProblem(w: {
  name: string;
  dailyWage: string;
  lang: SiteLanguage;
  twin: boolean;
  askedTwin: boolean;
  highWage: boolean;
}): [Box, string] | null {
  if (!w.name.trim()) return ['name', mt.nameNeeded[w.lang]];
  if (w.twin && !w.askedTwin) return ['name', mt.sameName[w.lang]];
  if (!isValidMoney(w.dailyWage)) return ['wage', mt.wageNeeded[w.lang]];
  return w.highWage ? ['high', lb.highWageWarning[w.lang]] : null;
}

export function WorkerFormButtons({
  initial,
  lang,
  busy,
  onNext,
  onCancel,
}: Pick<SiteWorkerFormProps, 'initial' | 'lang' | 'busy' | 'onCancel'> & { onNext: () => void }) {
  return (
    <div class={css.stageActionsRow}>
      <Button type="submit" variant="primary" class={css.primaryCta} disabled={busy}>
        {lb.saveWorkerBtn[lang]}
      </Button>
      {!initial && (
        <Button disabled={busy} onClick={onNext}>
          {mt.saveNext[lang]}
        </Button>
      )}
      <Button variant="ghost" disabled={busy} onClick={onCancel}>
        {s.cancelWizardBtn[lang]}
      </Button>
    </div>
  );
}

export function WageAndPhone(props: {
  lang: SiteLanguage;
  dailyWage: string;
  phone: string;
  error: string | null;
  onWage: (value: string) => void;
  onPhone: (value: string) => void;
}) {
  const { lang } = props;
  return (
    <div class={css.stageInputsGrid}>
      <Field id="cp-worker-wage" label={lb.workerWageLabel[lang]} error={props.error}>
        <NumberField
          id="cp-worker-wage"
          prefix="₹"
          value={props.dailyWage}
          placeholder={`${mt.eg[lang]} 900`}
          onValue={props.onWage}
        />
      </Field>
      <Field id="cp-worker-phone" label={lb.workerPhoneLabel[lang]}>
        <TextInput id="cp-worker-phone" type="tel" value={props.phone} onValue={props.onPhone} />
      </Field>
    </div>
  );
}

export function HighWageBlock(
  props: Parameters<typeof HighWageConfirm>[0] & { show: boolean; error: string | null },
) {
  return (
    <>
      {props.show && <HighWageConfirm {...props} />}
      {props.error && (
        <div id="cp-worker-high">
          <InlineAlert tone="danger" role="alert">
            <p>{props.error}</p>
          </InlineAlert>
        </div>
      )}
    </>
  );
}

/** What the form hands over: empty optional fields are left out. */
export function workerDraft(
  typed: { name: string; trade: string; dailyWage: string; phone: string },
  id: string | undefined,
  fixPastDays: boolean,
) {
  const phone = typed.phone.trim();
  return {
    ...(id ? { id } : {}),
    name: typed.name,
    trade: typed.trade,
    dailyWage: typed.dailyWage,
    ...(fixPastDays ? { fixPastDays } : {}),
    ...(phone ? { phone } : {}),
  };
}

export function NameField(props: {
  lang: SiteLanguage;
  name: string;
  error: string | null;
  onName: (value: string) => void;
}) {
  return (
    <Field id="cp-worker-name" label={lb.workerNameLabel[props.lang]} error={props.error}>
      <TextInput id="cp-worker-name" value={props.name} onValue={props.onName} />
    </Field>
  );
}
