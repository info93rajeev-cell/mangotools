import type { SiteManagement } from '@mangotools/runtime';
import { Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { Icon } from '../../../primitives/Icon.tsx';
import { BillPayments, proofText } from './BillPayments.tsx';
import { billState } from './billPayments.ts';
import { ConfirmRemove } from './ConfirmRemove.tsx';
import type { ContractProps } from './ContractPanel.tsx';
import { rupees } from './contract.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { formatInr, formatTableDate } from './siteFormat.ts';
import {
  EXPENSE_CATEGORY_LABELS,
  siteMaterialsStrings as ms,
  siteMoneyStrings as my,
} from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';

export function ExpenseTable({
  site,
  lang,
  busy,
  onRemove,
  onUpdateSite,
}: Pick<ContractProps, 'onUpdateSite'> & {
  site: SiteManagement;
  lang: SiteLanguage;
  busy: boolean;
  onRemove: (id: string) => void;
}) {
  const [asked, setAsked] = useState<string | null>(null);
  const stageName = (id: string | undefined) => {
    const stage = site.stages.find((item) => item.id === id);
    return stage ? ` · ${stageFullName(stage, lang, site.role)}` : '';
  };
  return (
    <section class={page.card} aria-labelledby="expense-list-heading">
      <h3 id="expense-list-heading">{my.expenseHistoryHeading[lang]}</h3>
      {asked && (
        <ConfirmRemove
          lang={lang}
          busy={busy}
          onCancel={() => setAsked(null)}
          onConfirm={() => {
            onRemove(asked);
            setAsked(null);
          }}
        />
      )}
      <div class={page.tableWrap}>
        <table class={page.table}>
          <thead>
            <tr>
              <th scope="col">{ms.dateLabel[lang]}</th>
              <th scope="col">{pg.colWhat[lang]}</th>
              <th scope="col" class={page.num}>
                {pg.colAmount[lang]}
              </th>
              <th scope="col" class={page.num}>
                {pg.colPaid[lang]}
              </th>
              <th scope="col">
                <span class="visually-hidden">{ms.deleteEntryBtn[lang]}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {[...site.expenses].reverse().map((entry) => (
              <Fragment key={entry.id}>
                <tr data-expense-entry={entry.id}>
                  <td>{formatTableDate(entry.date, lang)}</td>
                  <td>
                    <strong>{entry.description}</strong>
                    <small>
                      {EXPENSE_CATEGORY_LABELS[entry.category][lang]}
                      {stageName(entry.stageId)}
                    </small>
                    {proofText(entry, lang) && <small>{proofText(entry, lang)}</small>}
                  </td>
                  <td class={page.num}>{formatInr(entry.amount)}</td>
                  <td class={page.num}>{formatInr(rupees(billState(entry).paid))}</td>
                  <td>
                    <button
                      type="button"
                      class={page.iconBtn}
                      aria-label={`${ms.deleteEntryBtn[lang]}: ${entry.description}`}
                      onClick={() => setAsked(entry.id)}
                    >
                      <Icon name="trash-2" />
                    </button>
                  </td>
                </tr>
                {(billState(entry).remaining > 0n || entry.payments) && (
                  <tr data-under="">
                    <td colSpan={5}>
                      <BillPayments
                        list="expenses"
                        bill={entry}
                        lang={lang}
                        busy={busy}
                        onUpdateSite={onUpdateSite}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {site.expenses.length === 0 && (
              <tr>
                <td colSpan={5}>{my.noExpensesYet[lang]}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
