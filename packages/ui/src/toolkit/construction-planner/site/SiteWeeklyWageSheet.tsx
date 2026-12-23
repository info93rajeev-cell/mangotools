import type { SiteManagement } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { weekBoundsForDate } from './labourActions.ts';
import { formatWorkerBalanceLabel } from './SitePaymentsPanel.tsx';
import { type EngineResponse, runSiteLedger } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { addCalendarDays, formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import { siteLabourStrings as lb } from './siteLabourStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { usePrintAlone } from './usePrintAlone.ts';

function WeeklyWageRow({
  worker,
  row,
  lang,
}: {
  worker: SiteManagement['workers'][number];
  row: SiteLedgerOutput['workers'][number];
  lang: SiteLanguage;
}) {
  return (
    <tr>
      <td>
        <strong>{worker.name}</strong>
        <div class={css.tableSubtext}>{worker.trade}</div>
      </td>
      <td>{row.present}</td>
      <td>{row.half}</td>
      <td>{row.absent}</td>
      <td>{row.overtimeHours}</td>
      <td>{formatInr(row.earned)}</td>
      <td>{formatInr(row.paid)}</td>
      <td>{formatWorkerBalanceLabel(row.balanceToDate, lang)}</td>
      <td class={css.signCell} />
    </tr>
  );
}

export function SiteWeeklyWageSheet({
  projectName,
  site,
  lang,
}: {
  projectName: string;
  site: SiteManagement;
  lang: SiteLanguage;
}) {
  const [weekStart, setWeekStart] = useState(() => weekBoundsForDate(localTodayIso()).from);
  const { printing, print } = usePrintAlone();
  const weekEnd = addCalendarDays(weekStart, 6);
  const [weeklyRes, setWeeklyRes] = useState<EngineResponse<SiteLedgerOutput> | null>(null);

  useEffect(() => {
    let alive = true;
    void runSiteLedger(site, { from: weekStart, to: weekEnd }, lang).then((res) => {
      if (alive) setWeeklyRes(res);
    });
    return () => {
      alive = false;
    };
  }, [site, weekStart, weekEnd, lang]);

  const weeklyLedger = weeklyRes?.ok ? weeklyRes.output : null;
  const workerById = new Map(site.workers.map((w) => [w.id, w]));

  return (
    <section
      data-print-alone={printing ? '' : undefined}
      class={css.printableSheet}
      aria-labelledby="weekly-wage-heading"
    >
      <div class={`${css.datePickerBar} no-print`}>
        <div class={css.modeCluster}>
          <Button variant="secondary" onClick={() => setWeekStart(addCalendarDays(weekStart, -7))}>
            {lb.prevWeekBtn[lang]}
          </Button>
          <Button variant="secondary" onClick={() => setWeekStart(addCalendarDays(weekStart, 7))}>
            {lb.nextWeekBtn[lang]}
          </Button>
        </div>
        <Button variant="primary" class={css.primaryCta} icon="printer" onClick={print}>
          {lb.printWeeklyBtn[lang]}
        </Button>
      </div>
      <h3 id="weekly-wage-heading" class={css.heroHeading}>
        {lb.weeklyTitle[lang]} · {projectName}
      </h3>
      {weeklyRes && !weeklyRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{weeklyRes.errorMessage}</p>
        </InlineAlert>
      )}
      <p class={css.heroDates}>
        {formatSiteDate(weekStart, lang)} – {formatSiteDate(weekEnd, lang)} · {lb.earnedLabel[lang]}
        : <strong>{weeklyLedger ? formatInr(weeklyLedger.labour) : '—'}</strong>
      </p>
      <div class={css.tableScrollWrap}>
        <table class={css.wageTable}>
          <thead>
            <tr>
              <th>{lb.workerNameLabel[lang]}</th>
              <th>{lb.statusPresent[lang]}</th>
              <th>{lb.statusHalf[lang]}</th>
              <th>{lb.statusAbsent[lang]}</th>
              <th>OT</th>
              <th>{lb.earnedLabel[lang]}</th>
              <th>{lb.paidLabel[lang]}</th>
              <th>{lb.tabBalances[lang]}</th>
              <th>{lb.signatureCol[lang]}</th>
            </tr>
          </thead>
          <tbody>
            {(weeklyLedger?.workers ?? []).map((row) => {
              const worker = workerById.get(row.workerId);
              return worker ? (
                <WeeklyWageRow key={row.workerId} worker={worker} row={row} lang={lang} />
              ) : null;
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
