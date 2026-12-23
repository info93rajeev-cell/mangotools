import type { ConstructionProject } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import printCss from '../printReport.module.css';
import { billState } from './billPayments.ts';
import { rupees } from './contract.ts';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { type EngineResponse, runSiteLedger } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { formatInr, formatSiteDate } from './siteFormat.ts';
import {
  EXPENSE_CATEGORY_LABELS,
  MATERIAL_PRESET_LABELS,
  siteMaterialsStrings as ms,
  siteMoneyStrings as my,
} from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { storeyLabel } from './stageBuilder.ts';

function printMaterialName(name: string, lang: SiteLanguage): string {
  return MATERIAL_PRESET_LABELS[name.toLowerCase()]?.[lang] ?? name;
}

export function SitePrintSummary({
  project,
  lang,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
}) {
  const site = project.site;
  const hasSiteData = Boolean(
    site?.plan || site?.workers.length || site?.materials.length || site?.expenses.length,
  );
  const [ledgerRes, setLedgerRes] = useState<EngineResponse<SiteLedgerOutput> | null>(null);

  useEffect(() => {
    if (!site || !hasSiteData) return;
    let alive = true;
    void runSiteLedger(site, undefined, lang).then((res) => {
      if (alive) setLedgerRes(res);
    });
    return () => {
      alive = false;
    };
  }, [site, hasSiteData, lang]);

  if (!site || !hasSiteData) return null;
  const out = ledgerRes?.ok ? ledgerRes.output : null;
  const doneStages = site.stages.filter((s) => s.status === 'done').length;

  return (
    <div
      class={printCss.paper}
      data-construction-report=""
      data-site-print-summary=""
      aria-hidden="true"
    >
      <header>
        <h2>{my.printSummaryHeading[lang]}</h2>
        <p>
          <strong>{project.name}</strong>
          {site.plan
            ? ` · ${storeyLabel(site.plan.storeys, lang)} · ${site.plan.builtUpAreaSqFtPerFloor} sq ft/floor · ${formatSiteDate(site.plan.startDate, lang)}`
            : ''}
        </p>
        <p>
          {doneStages}/{site.stages.length}
        </p>
      </header>
      {out && (
        <table>
          <thead>
            <tr>
              <th>{my.totalCostLabel[lang]}</th>
              <th>{my.cashPaidLabel[lang]}</th>
              <th>{my.payableLabel[lang]}</th>
              <th>{my.workerAdvanceLabel[lang]}</th>
              <th>{my.labourSplitLabel[lang]}</th>
              <th>{my.materialSplitLabel[lang]}</th>
              <th>{my.otherSplitLabel[lang]}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{formatInr(out.totalCost)}</td>
              <td>{formatInr(out.cashPaid)}</td>
              <td>{formatInr(out.dueToPay)}</td>
              <td>{formatInr(out.workerAdvance)}</td>
              <td>{formatInr(out.labour)}</td>
              <td>{formatInr(out.material)}</td>
              <td>{formatInr(out.expense)}</td>
            </tr>
          </tbody>
        </table>
      )}
      {out && out.stock.length > 0 && (
        <section>
          <h3>{ms.stockHeading[lang]}</h3>
          <ul>
            {out.stock.map((item) => (
              <li key={`${item.material}-${item.unit}`}>
                {printMaterialName(item.material, lang)}: {item.inHand} {item.unit}
              </li>
            ))}
          </ul>
        </section>
      )}
      {site.expenses.length > 0 && (
        <section>
          <h3>{my.expenseHistoryHeading[lang]}</h3>
          <ul>
            {site.expenses.map((e) => (
              <li key={e.id}>
                {formatSiteDate(e.date, lang)} · {EXPENSE_CATEGORY_LABELS[e.category][lang]} ·{' '}
                {e.description}: {formatInr(e.amount)} · {pg.colPaid[lang]}{' '}
                {formatInr(rupees(billState(e).paid))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
