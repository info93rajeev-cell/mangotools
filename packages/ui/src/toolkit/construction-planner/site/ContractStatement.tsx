import { Button } from '../../../primitives/Button.tsx';
import { proofText } from './BillPayments.tsx';
import { billState } from './billPayments.ts';
import type { ContractProps } from './ContractPanel.tsx';
import { paymentState, rupees } from './contract.ts';
import { extraText } from './extraStrings.ts';
import { extraState, otherContractorPayments } from './extraWork.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import css from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { paymentStrings as ps } from './paymentStrings.ts';
import { money } from './savedLine.ts';
import { formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import { usePrintAlone } from './usePrintAlone.ts';

type Props = Pick<ContractProps, 'project' | 'site' | 'lang'>;

function agreedRows({ site, lang }: Props) {
  const stages = (site.contractStages ?? []).map((term) => {
    const { entries, paid, remaining } = paymentState(site, term);
    return {
      id: term.id,
      name: term.name,
      amount: BigInt(term.amountPaise),
      entries,
      paid,
      remaining,
    };
  });
  const extras = (site.extraWork ?? [])
    .filter((item) => item.status === 'approved')
    .map((item) => {
      const day = item.decidedOn ? formatSiteDate(item.decidedOn, lang) : '';
      const name = `${extraText('title', lang)}: ${item.change} (${item.decidedBy}, ${day})`;
      const amount = BigInt(item.pricePaise);
      const state = extraState(site, item);
      return { id: item.id, name, amount, ...state, remaining: amount - state.paid };
    });
  const free = site.expenses
    .filter((e) => e.contractorAdvance)
    .map((e) => {
      const paid = billState(e).paid;
      const name = `${mt.advanceGiven[lang]}: ${e.description}`;
      return { id: e.id, name, amount: 0n, entries: [e], paid, remaining: -paid };
    });
  return [...stages, ...extras, ...free];
}

/** One paper with what was agreed, every payment with its proof, and what is left. */
function StatementSheet(props: Props) {
  const { project, lang } = props;
  const rows = agreedRows(props);
  const sum = (key: 'amount' | 'paid' | 'remaining') =>
    formatInr(rupees(rows.reduce((total, row) => total + row[key], 0n)));
  const payments = rows
    .flatMap((row) => row.entries.map((e) => ({ ...e, what: row.name })))
    .sort((a, b) => a.date.localeCompare(b.date));
  const other = otherContractorPayments(props.site).reduce((t, e) => t + billState(e).paid, 0n);
  return (
    <div data-print-alone="" class={css.paper}>
      <h2>
        {ps.statementTitle[lang]} · {project.name}
      </h2>
      <p>{formatSiteDate(localTodayIso(), lang)}</p>
      <table class={css.table}>
        <thead>
          <tr>
            <th>{pg.colWhat[lang]}</th>
            <th class={css.num}>{extraText('agreed', lang)}</th>
            <th class={css.num}>{pg.colPaid[lang]}</th>
            <th class={css.num}>{ps.left[lang]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.name}</td>
              <td class={css.num}>{formatInr(rupees(row.amount))}</td>
              <td class={css.num}>{formatInr(rupees(row.paid))}</td>
              <td class={css.num}>{formatInr(rupees(row.remaining))}</td>
            </tr>
          ))}
          <tr>
            <td>
              <strong>{extraText('total', lang)}</strong>
            </td>
            <td class={css.num}>{sum('amount')}</td>
            <td class={css.num}>{sum('paid')}</td>
            <td class={css.num}>{sum('remaining')}</td>
          </tr>
        </tbody>
      </table>
      {other > 0n && (
        <p>
          {mt.contractorOther[lang]}: <strong>{money(other)}</strong>.{' '}
          {mt.contractorOtherNote[lang]}
        </p>
      )}
      <h3>{ps.given[lang]}</h3>
      <table class={css.table}>
        <tbody>
          {payments.map((e) => (
            <tr key={e.id}>
              <td>{formatSiteDate(e.date, lang)}</td>
              <td>
                {e.what}
                <small>{[proofText(e, lang), e.earlyReason].filter(Boolean).join(' · ')}</small>
              </td>
              <td class={css.num}>{formatInr(e.amount)}</td>
            </tr>
          ))}
          {!payments.length && (
            <tr>
              <td>–</td>
            </tr>
          )}
        </tbody>
      </table>
      <p class={css.sign}>
        <span>{ps.signOwner[lang]}</span>
        <span>{ps.signContractor[lang]}</span>
      </p>
    </div>
  );
}

export function ContractStatementButton(props: Props) {
  const { printing, print } = usePrintAlone();
  if (!props.site.contractStages?.length && !props.site.extraWork?.length) return null;
  return (
    <div>
      <Button size="sm" icon="printer" onClick={print}>
        {ps.statement[props.lang]}
      </Button>
      {printing && <StatementSheet {...props} />}
    </div>
  );
}
