import type { MaterialMovement, SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { BillPayments } from './BillPayments.tsx';
import { billState } from './billPayments.ts';
import { ConfirmRemove } from './ConfirmRemove.tsx';
import type { ContractProps } from './ContractPanel.tsx';
import { draftKey, editDraft } from './entryDrafts.ts';
import { materialName, unitName } from './materialNames.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { shopBills } from './owed.ts';
import css from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { ReceiptHistory } from './ReceiptFields.tsx';
import { RowButtons } from './RowButtons.tsx';
import { SiteMaterialForm } from './SiteMaterialForm.tsx';
import { money } from './savedLine.ts';
import type { EngineResponse } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { formatInr, formatSiteDate, formatTableDate, localTodayIso } from './siteFormat.ts';
import { MOVEMENT_KIND_LABELS, siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { newestFirst, type RowAction, useRemoval } from './useRemoval.ts';

export function StockTable({
  ledgerRes,
  lang,
}: {
  ledgerRes: EngineResponse<SiteLedgerOutput> | null;
  lang: SiteLanguage;
}) {
  const stock = ledgerRes?.ok ? ledgerRes.output.stock : [];
  return (
    <section class={css.card} aria-labelledby="mat-stock-heading">
      <h3 id="mat-stock-heading">
        <CardIcon name="package" />
        {ms.stockHeading[lang]}
      </h3>
      {ledgerRes && !ledgerRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{ledgerRes.errorMessage}</p>
        </InlineAlert>
      )}
      <div class={css.tableWrap}>
        <table class={`${css.table} ${css.cards}`} data-stock-table="">
          <thead>
            <tr>
              <th scope="col">{pg.colMaterial[lang]}</th>
              <th scope="col" class={css.num}>
                {ms.receivedLabel[lang]}
              </th>
              <th scope="col" class={css.num}>
                {ms.usedLabel[lang]}
              </th>
              <th scope="col" class={css.num}>
                {ms.returnedLabel[lang]}
              </th>
              <th scope="col" class={css.num}>
                {ms.wastedLabel[lang]}
              </th>
              <th scope="col" class={css.num}>
                {pg.colLeft[lang]}
              </th>
            </tr>
          </thead>
          <tbody>
            {stock.map((item) => {
              const low = Number(item.inHand) <= 0;
              const small = [
                [ms.receivedLabel, item.received],
                [ms.usedLabel, item.used],
                [ms.returnedLabel, item.returned],
                [ms.wastedLabel, item.wasted],
              ] as const;
              return (
                <tr key={`${item.material}-${item.unit}`}>
                  <td data-title="">
                    <strong>{materialName(item.material, lang)}</strong>
                    <small>{unitName(item.unit, lang)}</small>
                  </td>
                  {small.map(([label, value]) => (
                    <td key={label.en} class={css.num} data-label={label[lang]}>
                      {value}
                    </td>
                  ))}
                  <td
                    class={`${css.num} ${css.left} ${low ? css.low : ''}`}
                    data-key=""
                    data-label={pg.colLeft[lang]}
                  >
                    {low ? '⚠ ' : ''}
                    {item.inHand}
                  </td>
                </tr>
              );
            })}
            {ledgerRes?.ok && stock.length === 0 && (
              <tr>
                <td colSpan={6}>{ms.noStockYet[lang]}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

type Pay = Pick<ContractProps, 'busy' | 'onUpdateSite'>;
interface EntriesProps extends Pay {
  projectId: string;
  shopDues?: ReadonlyMap<string, bigint>;
  site: SiteManagement;
  lang: SiteLanguage;
  stock: SiteLedgerOutput['stock'];
}

/** The entry in words, for its buttons and the delete question. */
function entryWords(entry: MaterialMovement, lang: SiteLanguage) {
  return [
    materialName(entry.material, lang),
    `${entry.quantity} ${unitName(entry.unit, lang)}`,
    entry.amount && formatInr(entry.amount),
    formatSiteDate(entry.date, lang),
  ]
    .filter(Boolean)
    .join(', ');
}

function EntryCells({ entry, site, lang }: { entry: MaterialMovement } & EntriesProps) {
  const stage = site.stages.find((item) => item.id === entry.stageId);
  const extra = [entry.supplier, stage && stageFullName(stage, lang, site.role), entry.note];
  const { paid, cut } = billState(entry);
  return (
    <>
      <td>{formatTableDate(entry.date, lang)}</td>
      <td>
        <strong>{materialName(entry.material, lang)}</strong>
        <small>{MOVEMENT_KIND_LABELS[entry.kind][lang]}</small>
        {extra.some(Boolean) && <small>{extra.filter(Boolean).join(' · ')}</small>}
        <ReceiptHistory entry={entry} lang={lang} />
      </td>
      <td class={css.num}>
        {entry.quantity}
        <small>{unitName(entry.unit, lang)}</small>
      </td>
      <td class={css.num}>
        {entry.amount ? formatInr(entry.amount) : '–'}
        {entry.amount && (
          <small>
            {pg.colPaid[lang]} {money(paid)}
          </small>
        )}
        {cut > 0n && (
          <small>
            {mt.cutShown[lang]} {money(cut)}
          </small>
        )}
      </td>
    </>
  );
}

function EntryRow(
  props: EntriesProps & {
    entry: MaterialMovement;
    action: RowAction;
    setAction: (action: RowAction) => void;
  },
) {
  const { entry, site, lang, busy, onUpdateSite, action, setAction } = props;
  const remove = useRemoval(site, lang, onUpdateSite);
  const words = entryWords(entry, lang);
  const mine = action?.id === entry.id ? action.mode : null;
  const received = entry.kind === 'received';
  return (
    <>
      <tr data-material-entry={entry.id}>
        <EntryCells {...props} />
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
                  void remove('materials', entry.id, words);
                }}
              />
            ) : (
              <SiteMaterialForm
                draftId={draftKey(props.projectId, 'material', entry.id)}
                id="cp-mat-edit"
                site={site}
                initial={entry}
                initialKind={entry.kind}
                stock={props.stock}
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
      {received && (
        <tr data-under="">
          <td colSpan={5}>
            {entry.amount ? (
              <BillPayments
                list="materials"
                shopDue={props.shopDues?.get(entry.supplier?.trim() ?? '')}
                bill={entry}
                lang={lang}
                busy={busy}
                onUpdateSite={onUpdateSite}
              />
            ) : (
              <button
                type="button"
                class={css.link}
                onClick={() => setAction({ id: entry.id, mode: 'edit' })}
              >
                {mt.billMissing[lang]}
              </button>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

export function EntriesTable(props: EntriesProps) {
  const { site, lang } = props;
  const shopDues = new Map(shopBills(site).map((s) => [s.name, s.due]));
  const [action, setAction] = useState<RowAction>(() =>
    editDraft(props.projectId, 'material', props.site.materials),
  );
  if (site.materials.length === 0) return null;
  return (
    <section class={css.card} aria-labelledby="mat-history-heading">
      <h3 id="mat-history-heading">
        <CardIcon name="list" />
        {ms.historyHeading[lang]}
      </h3>
      <div class={css.tableWrap}>
        <table class={css.table}>
          <thead>
            <tr>
              <th scope="col">{ms.dateLabel[lang]}</th>
              <th scope="col">{pg.colMaterial[lang]}</th>
              <th scope="col" class={css.num}>
                {pg.colQty[lang]}
              </th>
              <th scope="col" class={css.num}>
                {pg.colAmount[lang]}
              </th>
              <th scope="col">
                <span class="visually-hidden">{ms.deleteEntryBtn[lang]}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {newestFirst(site.materials).map((entry) => (
              <EntryRow
                key={entry.id}
                {...props}
                shopDues={shopDues}
                entry={entry}
                action={action}
                setAction={setAction}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
