import type { MaterialMovement, SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { BillPayments } from './BillPayments.tsx';
import { billState } from './billPayments.ts';
import { ConfirmRemove } from './ConfirmRemove.tsx';
import type { ContractProps } from './ContractPanel.tsx';
import { rupees } from './contract.ts';
import { materialName, unitName } from './materialNames.ts';
import css from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { ReceiptHistory } from './ReceiptFields.tsx';
import type { EngineResponse } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { formatInr, formatSiteDate, formatTableDate } from './siteFormat.ts';
import { MOVEMENT_KIND_LABELS, siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';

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
      <h3 id="mat-stock-heading">{ms.stockHeading[lang]}</h3>
      {ledgerRes && !ledgerRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{ledgerRes.errorMessage}</p>
        </InlineAlert>
      )}
      <div class={css.tableWrap}>
        <table class={css.table} data-stock-table="">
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
              return (
                <tr key={`${item.material}-${item.unit}`}>
                  <td>
                    <strong>{materialName(item.material, lang)}</strong>
                    <small>{unitName(item.unit, lang)}</small>
                  </td>
                  <td class={css.num}>{item.received}</td>
                  <td class={css.num}>{item.used}</td>
                  <td class={css.num}>{item.returned}</td>
                  <td class={css.num}>{item.wasted}</td>
                  <td class={`${css.num} ${css.left} ${low ? css.low : ''}`}>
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

function EntryRow({
  entry,
  site,
  lang,
  busy,
  onUpdateSite,
  onAsk,
}: Pay & {
  entry: MaterialMovement;
  site: SiteManagement;
  lang: SiteLanguage;
  onAsk: () => void;
}) {
  const stage = site.stages.find((item) => item.id === entry.stageId);
  const extra = [entry.supplier, stage && stageFullName(stage, lang, site.role), entry.note];
  const name = materialName(entry.material, lang);
  const { paid } = billState(entry);
  return (
    <>
      <tr data-material-entry={entry.id}>
        <td>{formatTableDate(entry.date, lang)}</td>
        <td>
          <strong>{name}</strong>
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
              {pg.colPaid[lang]} {formatInr(rupees(paid))}
            </small>
          )}
        </td>
        <td>
          <button
            type="button"
            class={css.iconBtn}
            aria-label={`${ms.deleteEntryBtn[lang]}: ${name}, ${formatSiteDate(entry.date, lang)}`}
            onClick={onAsk}
          >
            <Icon name="trash-2" />
          </button>
        </td>
      </tr>
      {entry.kind === 'received' && entry.amount && (
        <tr data-under="">
          <td colSpan={5}>
            <BillPayments
              list="materials"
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

export function EntriesTable({
  site,
  lang,
  busy,
  onUpdateSite,
  onRemove,
}: Pay & {
  site: SiteManagement;
  lang: SiteLanguage;
  onRemove: (id: string) => void;
}) {
  const [asked, setAsked] = useState<string | null>(null);
  if (site.materials.length === 0) return null;
  return (
    <section class={css.card} aria-labelledby="mat-history-heading">
      <h3 id="mat-history-heading">{ms.historyHeading[lang]}</h3>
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
            {[...site.materials].reverse().map((entry) => (
              <EntryRow
                key={entry.id}
                entry={entry}
                site={site}
                lang={lang}
                busy={busy}
                onUpdateSite={onUpdateSite}
                onAsk={() => setAsked(entry.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
