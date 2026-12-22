import type { ConstructionProject, MaterialMovement, SiteManagement } from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { ChoicesPanel } from './ChoicesPanel.tsx';
import { addMaterialMovement, removeMaterialMovement } from './materialsMoneyActions.ts';
import { ReceiptHistory } from './ReceiptFields.tsx';
import { SiteMaterialForm } from './SiteMaterialForm.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { type EngineResponse, runSiteLedger } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput, SiteLedgerStockItem } from './siteEngineSchemas.ts';
import { formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import {
  MATERIAL_PRESET_LABELS,
  MATERIAL_UNIT_LABELS,
  MOVEMENT_KIND_LABELS,
  siteMaterialsStrings as ms,
} from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { floorLabel, stageTemplateById } from './stageStrings.ts';

function materialDisplayName(raw: string, lang: SiteLanguage): string {
  const preset = MATERIAL_PRESET_LABELS[raw.toLowerCase()];
  return preset ? preset[lang] : raw;
}

function materialUnitDisplay(raw: string, lang: SiteLanguage): string {
  const mapped = MATERIAL_UNIT_LABELS[raw.trim().toLowerCase()];
  return mapped ? mapped[lang] : raw;
}

function stageTitleById(site: SiteManagement, id: string | undefined, lang: SiteLanguage): string {
  if (!id) return '';
  const st = site.stages.find((x) => x.id === id);
  if (!st) return '';
  const name = st.customName ?? stageTemplateById(st.templateId)?.[lang] ?? st.templateId;
  const fl = floorLabel(st.floor, lang);
  return fl ? `${name} (${fl})` : name;
}

function StockCardsList({
  stock,
  ledgerRes,
  lang,
}: {
  stock: SiteLedgerStockItem[];
  ledgerRes: EngineResponse<SiteLedgerOutput> | null;
  lang: SiteLanguage;
}) {
  const lowItems = stock.filter((item) => {
    const qty = Number(item.inHand);
    return Number.isFinite(qty) && qty <= 0;
  });

  return (
    <section class={css.summaryPanel} aria-labelledby="mat-stock-heading">
      <h3 id="mat-stock-heading" class={css.summaryPanelTitle}>
        {ms.stockHeading[lang]}
      </h3>
      {ledgerRes && !ledgerRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{ledgerRes.errorMessage}</p>
        </InlineAlert>
      )}
      {ledgerRes?.ok && lowItems.length > 0 && (
        <InlineAlert tone="warning" title={s.stockAlertTitle[lang]}>
          <p>
            {lowItems
              .map(
                (i) =>
                  `${materialDisplayName(i.material, lang)}: ${i.inHand} ${materialUnitDisplay(i.unit, lang)}`,
              )
              .join(', ')}
          </p>
        </InlineAlert>
      )}
      {ledgerRes?.ok && stock.length === 0 && <p class={css.leadText}>{ms.noStockYet[lang]}</p>}
      {ledgerRes?.ok &&
        stock.map((item) => {
          const isLow = Number(item.inHand) <= 0;
          return (
            <div key={`${item.material}-${item.unit}`} class={css.workerRowCard}>
              <div class={css.workerRowTop}>
                <span class={css.stageName}>
                  {materialDisplayName(item.material, lang)} ({materialUnitDisplay(item.unit, lang)}
                  )
                </span>
                <span class={isLow ? css.badgeBlocked : css.badgeDone}>
                  {ms.inHandLabel[lang]}: {item.inHand} {materialUnitDisplay(item.unit, lang)}
                </span>
              </div>
              <p class={css.stageDateLine}>
                {ms.receivedLabel[lang]}: {item.received} · {ms.usedLabel[lang]}: {item.used} ·{' '}
                {ms.returnedLabel[lang]}: {item.returned} · {ms.wastedLabel[lang]}: {item.wasted}
              </p>
            </div>
          );
        })}
    </section>
  );
}

function MaterialHistoryList({
  site,
  confirmDeleteId,
  lang,
  busy,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  site: SiteManagement;
  confirmDeleteId: string | null;
  lang: SiteLanguage;
  busy: boolean;
  onAskDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (id: string) => void;
}) {
  if (site.materials.length === 0) return null;
  const rows: MaterialMovement[] = [...site.materials].reverse();

  return (
    <section class={css.summaryPanel} aria-labelledby="mat-history-heading">
      <h3 id="mat-history-heading" class={css.summaryPanelTitle}>
        {ms.historyHeading[lang]}
      </h3>
      {rows.map((entry) => {
        const linkedStage = stageTitleById(site, entry.stageId, lang);
        return (
          <div key={entry.id} class={css.workerRowCard} data-material-entry={entry.id}>
            <div class={css.paymentLogRow}>
              <div>
                <strong>
                  {materialDisplayName(entry.material, lang)} ·{' '}
                  {MOVEMENT_KIND_LABELS[entry.kind][lang]}
                </strong>{' '}
                <span>
                  — {entry.quantity} {materialUnitDisplay(entry.unit, lang)}
                </span>
                <p class={css.stageDateLine}>
                  {formatSiteDate(entry.date, lang)}
                  {entry.amount ? ` · ${formatInr(entry.amount)}` : ''}
                  {entry.paidAmount
                    ? ` (${lang === 'hi' ? 'दिया' : 'Paid'}: ${formatInr(entry.paidAmount)})`
                    : ''}
                  {entry.supplier ? ` · ${entry.supplier}` : ''}
                  {linkedStage ? ` · ${linkedStage}` : ''}
                  {entry.note ? ` · ${entry.note}` : ''}
                </p>
              </div>
              <Button variant="ghost" disabled={busy} onClick={() => onAskDelete(entry.id)}>
                {ms.deleteEntryBtn[lang]}
              </Button>
            </div>
            <ReceiptHistory entry={entry} lang={lang} />
            {confirmDeleteId === entry.id && (
              <InlineAlert tone="warning" role="alert">
                <p>{ms.confirmDeletePrompt[lang]}</p>
                <div class={css.modeCluster}>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => onConfirmDelete(entry.id)}
                  >
                    {ms.confirmYesBtn[lang]}
                  </Button>
                  <Button variant="ghost" onClick={onCancelDelete}>
                    {ms.cancelBtn[lang]}
                  </Button>
                </div>
              </InlineAlert>
            )}
          </div>
        );
      })}
    </section>
  );
}

export function SiteMaterialsView({
  project,
  lang,
  busy,
  onUpdateSite,
  onOpenBackup,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onOpenBackup: () => void;
}) {
  const site = project.site ?? createEmptySite('owner');
  const todayIso = localTodayIso();
  const [ledgerRes, setLedgerRes] = useState<EngineResponse<SiteLedgerOutput> | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void runSiteLedger(site, undefined, lang).then((res) => {
      if (alive) setLedgerRes(res);
    });
    return () => {
      alive = false;
    };
  }, [site, lang]);

  return (
    <div class={`${css.todayWrap} no-print`}>
      <section class={css.stagesSummaryCard} aria-labelledby="materials-heading">
        <h2 id="materials-heading" class={css.heroHeading}>
          {ms.materialsTitle[lang]}
        </h2>
      </section>
      <ChoicesPanel {...{ site, lang, busy, onUpdateSite }} />
      <StockCardsList
        stock={ledgerRes?.ok ? ledgerRes.output.stock : []}
        ledgerRes={ledgerRes}
        lang={lang}
      />
      <SiteMaterialForm
        stages={site.stages}
        todayIso={todayIso}
        lang={lang}
        busy={busy}
        onSave={(entry) => onUpdateSite((prev) => addMaterialMovement(prev, entry))}
      />
      <MaterialHistoryList
        site={site}
        confirmDeleteId={confirmDeleteId}
        lang={lang}
        busy={busy}
        onAskDelete={setConfirmDeleteId}
        onCancelDelete={() => setConfirmDeleteId(null)}
        onConfirmDelete={(id) => {
          setConfirmDeleteId(null);
          void onUpdateSite((prev) => removeMaterialMovement(prev, id));
        }}
      />
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}
