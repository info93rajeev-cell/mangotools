import type { ConstructionProject, ContractStage, SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { proofText } from './BillPayments.tsx';
import { ContractorOther } from './ContractorOther.tsx';
import { ContractStatementButton } from './ContractStatement.tsx';
import { addTerm, openFaults, paise, paymentState, removeTerm, rupees } from './contract.ts';
import { contractText } from './contractStrings.ts';
import {
  advances,
  extraState,
  payable,
  payStage,
  promises,
  reductions,
  totals,
} from './extraWork.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { PaymentForm } from './PaymentForm.tsx';
import { useSay } from './SavedNotice.tsx';
import { savedLine } from './savedLine.ts';
import { formatInr, formatSiteDate } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { stagePartProgress } from './stageParts.ts';

export interface ContractProps {
  project: ConstructionProject;
  site: SiteManagement;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>;
}

function TermsForm({
  lang,
  project,
  site,
  busy,
  onUpdateSite,
  onDone,
}: ContractProps & { onDone: () => void }) {
  const t = (k: string) => contractText(k, lang);
  const [error, say] = useState('');
  const sayLine = useSay();
  async function save(form: HTMLFormElement) {
    const data = new FormData(form),
      amount = paise(String(data.get('amount'))),
      name = String(data.get('name')).trim();
    const stageIds = data.getAll('links').map(String);
    if (!name) return say(t('noName'));
    if (!amount) return say(t('badAmount'));
    if (!stageIds.length) return say(t('noStage'));
    const term = {
      id: crypto.randomUUID(),
      name,
      stageIds,
      partIds: data.getAll('part').map(String),
      amountPaise: String(amount),
    };
    try {
      await onUpdateSite((prev) => addTerm(prev, term));
      sayLine(savedLine(lang, name, rupees(amount)));
      onDone();
    } catch {
      say(t('saveError'));
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(e.currentTarget);
      }}
    >
      <label>
        {t('name')}
        <input class={css.inputLarge} name="name" required maxLength={160} />
      </label>
      <label>
        {t('amount')}
        <input class={css.inputLarge} name="amount" required inputMode="decimal" />
      </label>
      <details>
        <summary>{t('link')}</summary>
        {site.stages.map((stage) => (
          <p key={stage.id}>
            <label>
              <input type="checkbox" name="links" value={stage.id} />{' '}
              {stageFullName(stage, lang, site.role)}
            </label>
          </p>
        ))}
      </details>
      {!!project.buildModel?.parts.length && (
        <details>
          <summary>{t('parts')}</summary>
          {project.buildModel.parts.map((part) => (
            <p key={part.id}>
              <label>
                <input type="checkbox" name="part" value={part.id} /> {part.mark} · {part.level}
              </label>
            </p>
          ))}
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>
        {t('add')}
      </Button>
    </form>
  );
}

function StageRow(props: ContractProps & { term: ContractStage }) {
  const { term, site, lang, project } = props;
  const t = (k: string) => contractText(k, lang);
  const { entries, state, due, paid, remaining } = paymentState(site, term);
  const [error, say] = useState('');
  const [paying, setPaying] = useState(false);
  async function remove() {
    if (!window.confirm(t('removeAsk'))) return;
    try {
      await props.onUpdateSite((prev) => removeTerm(prev, term.id));
    } catch {
      say(t('saveError'));
    }
  }
  const unmatched = site.stages
    .filter((s) => term.stageIds.includes(s.id) && s.status === 'done')
    .reduce((sum, s) => sum + (stagePartProgress(project, s)?.pending.length ?? 0), 0);
  const issues = openFaults(term, project.buildModel, project.memberLinks);
  const leftToPay = payable(site, remaining);
  return (
    <>
      <tr>
        <td>
          <strong>{term.name}</strong>
          <small>
            {t(state)} ·{' '}
            {site.stages
              .filter((s) => term.stageIds.includes(s.id))
              .map((s) => stageFullName(s, lang, site.role))
              .join(' · ')}
          </small>
          {!due && remaining > 0n && leftToPay > 0n && <small>{t('pending')}</small>}
          {remaining > 0n && leftToPay === 0n && (
            <small>{(advances(site) > 0n ? mt.settledByAdvance : mt.settledByCut)[lang]}</small>
          )}
          {unmatched > 0 && (
            <small>
              ⚠ {unmatched} {t('partsOpen')}
            </small>
          )}
          {issues.map((f, i) => (
            <small key={i}>
              {t('wait')} {f.description}
            </small>
          ))}
        </td>
        <td class={page.num}>{formatInr(rupees(BigInt(term.amountPaise)))}</td>
        <td class={page.num}>{formatInr(rupees(paid))}</td>
        <td class={page.num}>{formatInr(rupees(remaining))}</td>
        <td>
          {leftToPay > 0n && !paying && (
            <Button variant="secondary" disabled={props.busy} onClick={() => setPaying(true)}>
              {t('record')}
            </Button>
          )}
          {!entries.length && (
            <Button variant="ghost" disabled={props.busy} onClick={() => void remove()}>
              {t('remove')}
            </Button>
          )}
        </td>
      </tr>
      {(paying || entries.length > 0 || error) && (
        <tr data-under="">
          <td colSpan={5}>
            {entries.map((e) => (
              <p key={e.id} class={page.muted}>
                {formatSiteDate(e.date, lang)} · {formatInr(e.amount)}
                {proofText(e, lang) ? ` · ${proofText(e, lang)}` : ''}
                {e.earlyReason ? ` · ${e.earlyReason}` : ''}
              </p>
            ))}
            {paying && (
              <PaymentForm
                lang={lang}
                busy={props.busy}
                remaining={leftToPay}
                what={term.name}
                needsReason={!due}
                onClose={() => setPaying(false)}
                onPay={(payment) => props.onUpdateSite((prev) => payStage(prev, term.id, payment))}
              />
            )}
            {error && <p role="alert">{error}</p>}
          </td>
        </tr>
      )}
    </>
  );
}

export function ContractPanel(props: ContractProps) {
  const { lang, site } = props;
  const [adding, setAdding] = useState(!site.contractStages?.length);
  const terms = site.contractStages ?? [];
  const { total } = totals(site);
  const done = terms
    .filter((term) => paymentState(site, term).due)
    .reduce((sum, term) => sum + BigInt(term.amountPaise), 0n);
  const paidExtra = (site.extraWork ?? []).reduce((s, item) => s + extraState(site, item).paid, 0n);
  const paidSum = terms.reduce(
    (sum, term) => sum + paymentState(site, term).paid,
    advances(site) + paidExtra,
  );
  const toPayNow = promises(site).due;
  const summaryLine =
    lang === 'hi'
      ? `ठेका ${formatInr(rupees(total))} · काम हुआ ${formatInr(rupees(done))} · दिया ${formatInr(rupees(paidSum))} · अभी देना ${formatInr(rupees(toPayNow))}`
      : `Contract ${formatInr(rupees(total))} · Work done ${formatInr(rupees(done))} · Paid ${formatInr(rupees(paidSum))} · To pay now ${formatInr(rupees(toPayNow))}`;

  return (
    <section class={page.card}>
      <div class={page.head}>
        <div class={page.headText}>
          <h3>
            <CardIcon name="briefcase" />
            {contractText('title', lang)}
          </h3>
          <p>{summaryLine}</p>
        </div>
        <div class={page.actions}>
          <ContractStatementButton {...props} />
          {site.stages.length > 0 && !adding && (
            <Button icon="plus" onClick={() => setAdding(true)}>
              {contractText('add', lang)}
            </Button>
          )}
        </div>
      </div>
      {reductions(site) > 0n && (
        <p class={page.muted} role="note">
          {contractText('cut', lang)} {formatInr(rupees(reductions(site)))}
        </p>
      )}
      {promises(site).overpaid > 0n && (
        <p role="alert">
          ⚠ {contractText('overpaid', lang)} {formatInr(rupees(promises(site).overpaid))}
        </p>
      )}
      {terms.length > 0 && (
        <div class={page.tableWrap}>
          <table class={page.table}>
            <thead>
              <tr>
                <th>{contractText('name', lang)}</th>
                <th class={page.num}>{contractText('amount', lang)}</th>
                <th class={page.num}>{contractText('paidSum', lang)}</th>
                <th class={page.num}>{contractText('left', lang)}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {terms.map((term) => (
                <StageRow key={term.id} {...props} term={term} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ContractorOther {...props} />
      {!site.stages.length && <p class={page.muted}>{contractText('empty', lang)}</p>}
      {site.stages.length > 0 && adding && <TermsForm {...props} onDone={() => setAdding(false)} />}
    </section>
  );
}
