import type { ExtraWork } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { proofText } from './BillPayments.tsx';
import type { ContractProps } from './ContractPanel.tsx';
import { rupees } from './contract.ts';
import { extraText } from './extraStrings.ts';
import {
  decide,
  extraState,
  payable,
  payExtra,
  propose,
  signedPrice,
  totals,
} from './extraWork.ts';
import { PaymentForm } from './PaymentForm.tsx';
import { paymentStrings as ps } from './paymentStrings.ts';
import { useSay } from './SavedNotice.tsx';
import { savedLine } from './savedLine.ts';
import { formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';

type Name =
  | 'change'
  | 'why'
  | 'price'
  | 'extraDays'
  | 'askedBy'
  | 'date'
  | 'decidedBy'
  | 'decidedOn';
function value(data: FormData, k: Name) {
  return String(data.get(k) ?? '').trim();
}
function input(name: Name, lang: SiteLanguage) {
  const date = name === 'date' || name === 'decidedOn';
  return (
    <label key={name}>
      {extraText(name, lang)}
      <input
        name={name}
        type={date ? 'date' : 'text'}
        class={date ? css.dateInput : css.inputLarge}
        required
        maxLength={500}
        defaultValue={date ? localTodayIso() : undefined}
        inputMode={name === 'extraDays' ? 'numeric' : undefined}
      />
    </label>
  );
}
function Proposal({ busy, lang, onUpdateSite }: ContractProps) {
  const [error, say] = useState('');
  const sayLine = useSay();
  async function save(form: HTMLFormElement) {
    const data = new FormData(form),
      get = (k: Name) => value(data, k);
    const price = signedPrice(get('price').replace('−', '-')),
      days = get('extraDays');
    const change = get('change'),
      why = get('why'),
      askedBy = get('askedBy'),
      date = get('date');
    if (
      !change ||
      !why ||
      !askedBy ||
      !date ||
      price === null ||
      !/^\d{1,5}$/.test(days) ||
      Number(days) > 36500
    )
      return say(extraText('invalid', lang));
    const item: ExtraWork = {
      id: crypto.randomUUID(),
      status: 'proposed',
      change,
      why,
      askedBy,
      date,
      pricePaise: String(price),
      extraDays: Number(days),
    };
    try {
      await onUpdateSite((prev) => propose(prev, item));
      sayLine(savedLine(lang, change));
      form.reset();
      say('');
    } catch {
      say(extraText('error', lang));
    }
  }
  return (
    <form
      class={css.summaryPanel}
      onSubmit={(e) => {
        e.preventDefault();
        void save(e.currentTarget);
      }}
    >
      {input('change', lang)}
      {input('why', lang)}
      <div class={css.stageInputsGrid}>
        {input('price', lang)}
        {input('extraDays', lang)}
        {input('askedBy', lang)}
        {input('date', lang)}
      </div>
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>
        {extraText('propose', lang)}
      </Button>
    </form>
  );
}
function DecisionForm({
  item,
  site,
  lang,
  onUpdateSite,
  busy,
}: ContractProps & { item: ExtraWork }) {
  const [error, say] = useState('');
  const sayLine = useSay();
  async function save(form: HTMLFormElement, status: 'approved' | 'refused') {
    const data = new FormData(form);
    const decidedBy = value(data, 'decidedBy'),
      decidedOn = value(data, 'decidedOn');
    if (!decidedBy || decidedOn < item.date) return say(extraText('decision', lang));
    const d = { id: item.id, status, decidedBy, decidedOn };
    if (decide(site, d) === site) return say(extraText('range', lang));
    try {
      await onUpdateSite((prev) => decide(prev, d));
      sayLine(savedLine(lang, `${item.change}, ${extraText(status, lang)}`));
    } catch {
      say(extraText('error', lang));
    }
  }
  return (
    <form
      class={css.summaryPanel}
      onSubmit={(e) => {
        e.preventDefault();
        const button = e.submitter;
        if (button instanceof HTMLButtonElement)
          void save(e.currentTarget, button.value === 'approve' ? 'approved' : 'refused');
      }}
    >
      {input('decidedBy', lang)}
      {input('decidedOn', lang)}
      <p>{extraText('locked', lang)}</p>
      {error && <p role="alert">{error}</p>}
      <div class={css.modeCluster}>
        <button class={css.subTabBtn} type="submit" disabled={busy} value="approve">
          {extraText('approve', lang)}
        </button>
        <button class={css.subTabBtn} type="submit" disabled={busy} value="refuse">
          {extraText('refuse', lang)}
        </button>
      </div>
    </form>
  );
}
function PayExtra({ item, site, lang, busy, onUpdateSite }: ContractProps & { item: ExtraWork }) {
  const [open, setOpen] = useState(false);
  const { entries, remaining: priceLeft } = extraState(site, item);
  const remaining = payable(site, priceLeft);
  return (
    <>
      {entries.map((e) => (
        <p key={e.id}>
          ✓ {formatSiteDate(e.date, lang)} · {formatInr(e.amount)}
          {proofText(e, lang) && ` · ${proofText(e, lang)}`}
        </p>
      ))}
      {remaining > 0n && !open && (
        <Button variant="secondary" disabled={busy} onClick={() => setOpen(true)}>
          {ps.payRest[lang]} · {formatInr(rupees(remaining))}
        </Button>
      )}
      {open && (
        <PaymentForm
          lang={lang}
          busy={busy}
          remaining={remaining}
          what={item.change}
          notBefore={item.decidedOn}
          onClose={() => setOpen(false)}
          onPay={(payment) => onUpdateSite((prev) => payExtra(prev, item.id, payment))}
        />
      )}
    </>
  );
}
export function ExtraPanel(props: ContractProps) {
  const { site, lang } = props;
  const { agreed, changes, total, budget } = totals(site);
  const fmt = (v: bigint) => formatInr(rupees(v));
  return (
    <section class={css.summaryPanel}>
      <h3 class={css.summaryPanelTitle}>
        <CardIcon name="square-plus" />
        {extraText('title', lang)}
      </h3>
      <p>
        {extraText('agreed', lang)} · {fmt(agreed)}
      </p>
      <p>
        {extraText('approvedSum', lang)} · {fmt(changes)}
      </p>
      <p>
        <strong>
          {extraText('total', lang)} · {fmt(total)}
        </strong>
      </p>
      {budget !== null && (
        <p>
          {extraText('budget', lang)} · {fmt(budget)}
        </p>
      )}
      {site.extraWork?.map((item) => (
        <section key={item.id} class={css.summaryPanel}>
          <h4>
            {item.change} · {extraText(item.status, lang)}
          </h4>
          <p>
            {item.why} · {fmt(BigInt(item.pricePaise))} · {extraText('extraDays', lang)}{' '}
            {item.extraDays}
          </p>
          <p>
            {extraText('askedBy', lang)} · {item.askedBy} · {formatSiteDate(item.date, lang)}
          </p>
          {item.status === 'approved' && <PayExtra {...props} item={item} />}
          {item.status === 'proposed' ? (
            <DecisionForm item={item} {...props} />
          ) : (
            <p>
              {extraText('decidedBy', lang)} · {item.decidedBy} ·{' '}
              {item.decidedOn && formatSiteDate(item.decidedOn, lang)}
            </p>
          )}
        </section>
      ))}
      <Proposal {...props} />
    </section>
  );
}
