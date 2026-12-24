import type { ConstructionProject } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { partTitle } from '../model/partLabels.ts';
import { testText } from '../model/partTests.ts';
import printCss from '../printReport.module.css';
import { billState } from './billPayments.ts';
import { rupees } from './contract.ts';
import { unitName } from './materialNames.ts';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { PrintDues } from './PrintDues.tsx';
import { PrintPours } from './PrintPours.tsx';
import { gradedStages } from './pourGrade.ts';
import { testRecordText } from './StageTestRecord.tsx';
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
import { stageFullName } from './stageDependencies.ts';
import { tradeStageStrings as tt } from './tradeStageStrings.ts';
import { newestFirst } from './useRemoval.ts';

/** The paper stays at one or two pages; the CSV files hold every entry. */
const PRINTED_EXPENSES = 15;

function printMaterialName(name: string, lang: SiteLanguage): string {
  return MATERIAL_PRESET_LABELS[name.toLowerCase()]?.[lang] ?? name;
}

/** Every leak and wiring test that passed, with its readings: the proof for later. */
function PrintedTests({ project, lang }: { project: ConstructionProject; lang: SiteLanguage }) {
  const { parts = [], rooms = [] } = project.buildModel ?? {};
  const tests = parts.flatMap((part) =>
    part.log.flatMap((entry) => (entry.test ? [{ part, entry, test: entry.test }] : [])),
  );
  if (!tests.length) return null;
  return (
    <section>
      <h3>{tt.testsInPrint[lang]}</h3>
      <ul>
        {tests.map(({ part, entry, test }) => (
          <li key={entry.id}>
            {formatSiteDate(entry.date, lang)} · {partTitle(part, rooms, lang, parts)}:{' '}
            {testText(test, lang)}
            {entry.by ? ` · ${entry.by}` : ''}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SitePrintSummary({
  project,
  lang,
  hidden = false,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
  /** Stays mounted so its totals are ready the moment they are printed. */
  hidden?: boolean;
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

  if (!site || !hasSiteData || hidden) return null;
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
      {site.stages.length > 0 && (
        <section>
          <h3>{pg.stageStatus[lang]}</h3>
          <ul>
            {site.stages
              .filter((stage) => stage.status !== 'not-started')
              .map((stage) => (
                <li key={stage.id}>
                  {stage.status === 'done' ? '✓' : `${stage.progressPercent}%`}{' '}
                  {stageFullName(stage, lang, site.role)}
                  {stage.actualFinish ? ` · ${formatSiteDate(stage.actualFinish, lang)}` : ''}
                  {stage.holdPointConfirmedBy ? ` · ${stage.holdPointConfirmedBy}` : ''}
                  {stage.testRecord && <div>{testRecordText(stage, lang)}</div>}
                </li>
              ))}
          </ul>
        </section>
      )}
      <PrintPours site={site} stages={gradedStages(project)} lang={lang} />
      <PrintedTests project={project} lang={lang} />
      {out && out.stock.length > 0 && (
        <section>
          <h3>{ms.stockHeading[lang]}</h3>
          <ul>
            {out.stock.map((item) => (
              <li key={`${item.material}-${item.unit}`}>
                {printMaterialName(item.material, lang)}: {item.inHand} {unitName(item.unit, lang)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {out && <PrintDues project={project} out={out} lang={lang} />}
      {site.expenses.length > 0 && (
        <section>
          <h3>{my.expenseHistoryHeading[lang]}</h3>
          <ul>
            {newestFirst(site.expenses)
              .slice(0, PRINTED_EXPENSES)
              .map((e) => (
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
