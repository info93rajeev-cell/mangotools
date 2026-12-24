import type { SiteExpense, SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { CardIcon } from '../CardIcon.tsx';
import { BillPayments, proofText } from './BillPayments.tsx';
import { billState } from './billPayments.ts';
import { ConfirmRemove } from './ConfirmRemove.tsx';
import type { ContractProps } from './ContractPanel.tsx';
import { draftKey, editDraft } from './entryDrafts.ts';
import css from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { RowButtons } from './RowButtons.tsx';
import { SiteExpenseForm } from './SiteExpenseForm.tsx';
import { money } from './savedLine.ts';
import { formatInr, formatSiteDate, formatTableDate, localTodayIso } from './siteFormat.ts';
import {
  EXPENSE_CATEGORY_LABELS,
  siteMaterialsStrings as ms,
  siteMoneyStrings as my,
} from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { newestFirst, type RowAction, useRemoval } from './useRemoval.ts';

interface Props extends Pick<ContractProps, 'onUpdateSite'> {
  projectId: string;
  site: SiteManagement;
  lang: SiteLanguage;
  busy: boolean;
}

function ExpenseRow(
  props: Props & {
    entry: SiteExpense;
    action: RowAction;
    setAction: (action: RowAction) => void;
  },
) {
  const { entry, site, lang, busy, onUpdateSite, action, setAction } = props;
  const remove = useRemoval(site, lang, onUpdateSite);
  const stage = site.stages.find((item) => item.id === entry.stageId);
  const words = `${entry.description}, ${formatInr(entry.amount)}, ${formatSiteDate(entry.date, lang)}`;
  const mine = action?.id === entry.id ? action.mode : null;
  return (
    <>
      <tr data-expense-entry={entry.id}>
        <td>{formatTableDate(entry.date, lang)}</td>
        <td>
          <strong>{entry.description}</strong>
          <small>
            {EXPENSE_CATEGORY_LABELS[entry.category][lang]}
            {stage ? ` · ${stageFullName(stage, lang, site.role)}` : ''}
          </small>
          {proofText(entry, lang) && <small>{proofText(entry, lang)}</small>}
        </td>
        <td class={css.num}>{formatInr(entry.amount)}</td>
        <td class={css.num}>{money(billState(entry).paid)}</td>
        <td>
          <RowButtons
            lang={lang}
            what={words}
            onEdit={() => setAction({ id: entry.id, mode: 'edit' })}
            onDelete={() => setAction({ id: entry.id, mode: 'delete' })}
          />
        </td>
      </tr>
      {mine && (
        <tr data-under="">
          <td colSpan={5}>
            {mine === 'delete' ? (
              <ConfirmRemove
                lang={lang}
                busy={busy}
                what={words}
                onCancel={() => setAction(null)}
                onConfirm={() => {
                  setAction(null);
                  void remove('expenses', entry.id, words);
                }}
              />
            ) : (
              <SiteExpenseForm
                draftId={draftKey(props.projectId, 'expense', entry.id)}
                id="cp-exp-edit"
                site={site}
                initial={entry}
                todayIso={localTodayIso()}
                lang={lang}
                busy={busy}
                onUpdateSite={onUpdateSite}
                onClose={() => setAction(null)}
              />
            )}
          </td>
        </tr>
      )}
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
    </>
  );
}

export function ExpenseTable(props: Props) {
  const { site, lang } = props;
  const [action, setAction] = useState<RowAction>(() =>
    editDraft(props.projectId, 'expense', props.site.expenses),
  );
  return (
    <section class={css.card} aria-labelledby="expense-list-heading">
      <h3 id="expense-list-heading">
        <CardIcon name="list" />
        {my.expenseHistoryHeading[lang]}
      </h3>
      <div class={css.tableWrap}>
        <table class={css.table}>
          <thead>
            <tr>
              <th scope="col">{ms.dateLabel[lang]}</th>
              <th scope="col">{pg.colWhat[lang]}</th>
              <th scope="col" class={css.num}>
                {pg.colAmount[lang]}
              </th>
              <th scope="col" class={css.num}>
                {pg.colPaid[lang]}
              </th>
              <th scope="col">
                <span class="visually-hidden">{ms.deleteEntryBtn[lang]}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {newestFirst(site.expenses).map((entry) => (
              <ExpenseRow
                key={entry.id}
                {...props}
                entry={entry}
                action={action}
                setAction={setAction}
              />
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
