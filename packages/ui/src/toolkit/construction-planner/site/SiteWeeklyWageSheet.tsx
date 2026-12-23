import type { SiteManagement } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { weekBoundsForDate } from './labourActions.ts';
import { fill, moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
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
  now,
  heads,
  lang,
}: {
  worker: SiteManagement['workers'][number];
  row: SiteLedgerOutput['workers'][number];
  /** The same worker today. */
  now: SiteLedgerOutput['workers'][number] | undefined;
  heads: readonly string[];
  lang: SiteLanguage;
}) {
  return (
    <tr>
      <td data-title="">
        <strong>{worker.name}</strong>
        <div class={css.tableSubtext}>{worker.trade}</div>
      </td>
      <td data-label={heads[1]}>{row.present}</td>
      <td data-label={heads[2]}>{row.half}</td>
      <td data-label={heads[3]}>{row.absent}</td>
      <td data-label={heads[4]}>{row.overtimeHours}</td>
      <td data-label={heads[5]}>{formatInr(row.earned)}</td>
      <td data-label={heads[6]}>{formatInr(row.paid)}</td>
      <td data-label={heads[7]} data-key="">
        {formatWorkerBalanceLabel(row.balanceToDate, lang)}
      </td>
      <td data-label={heads[8]} data-key="">
        {now ? formatWorkerBalanceLabel(now.balance, lang) : '—'}
      </td>
      <td data-label={heads[9]} class={css.signCell} />
    </tr>
  );
}

export function SiteWeeklyWageSheet({
  projectName,
  site,
  lang,
  today,
}: {
  projectName: string;
  site: SiteManagement;
  lang: SiteLanguage;
  /** Balances over all days, for the "today" column. */
  today: SiteLedgerOutput['workers'];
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
  // A week still running is only worked out up to today.
  const asOn = weekEnd < localTodayIso() ? weekEnd : localTodayIso();
  const heads = [
    lb.workerNameLabel[lang],
    lb.statusPresent[lang],
    lb.statusHalf[lang],
    lb.statusAbsent[lang],
    'OT',
    lb.earnedLabel[lang],
    lb.paidLabel[lang],
    fill(mt.balanceAsOn[lang], { date: formatSiteDate(asOn, lang) }),
    mt.balanceToday[lang],
    lb.signatureCol[lang],
  ];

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
        <table class={`${css.wageTable} ${page.cards}`}>
          <thead>
            <tr>
              {heads.map((head) => (
                <th key={head}>{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(weeklyLedger?.workers ?? []).map((row) => {
              const worker = workerById.get(row.workerId);
              return worker ? (
                <WeeklyWageRow
                  key={row.workerId}
                  worker={worker}
                  row={row}
                  now={today.find((t) => t.workerId === row.workerId)}
                  heads={heads}
                  lang={lang}
                />
              ) : null;
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
