import type { SiteLanguage } from '../site/siteStrings.ts';
import { formatIsoDate } from './modelActions.ts';
import { modelText } from './modelStrings.ts';
import { partFaultStrings as fs } from './partFaultStrings.ts';
import css from './workSlip.module.css';
import type { SlipChoice, SlipTrade, WorkSlipData, WorkSlipItem } from './workSlip.ts';
import { workSlipStrings as ws } from './workSlipStrings.ts';

/** One table for the whole slip, so columns line up and the head repeats on paper. */
export function SlipTable({ slip, lang }: { slip: WorkSlipData; lang: SiteLanguage }) {
  const lists: [heading: string, items: readonly WorkSlipItem[]][] = [
    [modelText(ws.tomorrowHeading, lang), slip.tomorrow],
    [modelText(ws.runningHeading, lang), slip.running],
    [modelText(ws.notStartedHeading, lang), slip.notStarted],
  ];
  const filled = lists.filter(([, items]) => items.length > 0);
  if (!filled.length) return <p class={css.status}>{modelText(ws.emptyList, lang)}</p>;
  return (
    <table class={css.slipTable}>
      <thead>
        <tr>
          <th scope="col">{modelText(ws.whatCol, lang)}</th>
          <th scope="col">{modelText(ws.nextStepLabel, lang)}</th>
          <th scope="col">{modelText(ws.noteLineLabel, lang)}</th>
          <th scope="col">{modelText(ws.doneCol, lang)}</th>
        </tr>
      </thead>
      {filled.map(([heading, items]) => (
        <tbody key={heading}>
          <tr>
            <th colSpan={4} scope="rowgroup">
              {heading} ({items.length})
            </th>
          </tr>
          {items.map((item) => (
            <SlipRow key={item.id} item={item} lang={lang} />
          ))}
        </tbody>
      ))}
    </table>
  );
}

function SlipRow({ item, lang }: { item: WorkSlipItem; lang: SiteLanguage }) {
  return (
    <tr data-slip-item={item.slipTrade}>
      <td>
        <strong>{item.name}</strong>
        {item.facts && <div>{item.facts}</div>}
      </td>
      <td>
        {item.planned && <div class={css.planned}>{item.planned}</div>}
        {item.nextStep}
        {item.blockedBy && (
          <div class={css.blocked}>
            {modelText(ws.mustFinishFirstLabel, lang)}: {item.blockedBy}
          </div>
        )}
      </td>
      <td />
      <td>☐</td>
    </tr>
  );
}

const TRADES: readonly SlipTrade[] = [
  'electric',
  'water',
  'masonry',
  'plaster',
  'tile',
  'paint',
  'doors',
];

/** Asked first: a mason does not need the painter's list. */
export function TradeChips(props: {
  slip: WorkSlipData;
  value: SlipChoice['trade'];
  lang: SiteLanguage;
  onPick: (trade: SlipChoice['trade']) => void;
}) {
  const { slip, value, lang, onPick } = props;
  const all = [...slip.running, ...slip.tomorrow, ...slip.notStarted];
  const has = new Set(all.map((item) => item.slipTrade));
  const chip = (trade: 'all' | SlipTrade, label: string) => (
    <button
      key={trade}
      type="button"
      class={`${css.btn} ${value === trade ? css.btnPrimary : ''}`}
      aria-pressed={value === trade}
      onClick={() => onPick(trade)}
    >
      {label}
    </button>
  );
  return (
    <fieldset class={`${css.trades} ${css.noPrint}`} data-slip-trades="">
      <legend class={css.metaLabel}>{modelText(ws.tradePick, lang)}</legend>
      {TRADES.filter((trade) => has.has(trade)).map((trade) =>
        chip(trade, modelText(ws[trade as Exclude<SlipTrade, 'frame'>], lang)),
      )}
      {chip('all', modelText(ws.fullList, lang))}
    </fieldset>
  );
}

export function SlipFaults({ slip, lang }: { slip: WorkSlipData; lang: SiteLanguage }) {
  if (!slip.openFaults.length) return null;
  return (
    <section>
      <h3 class={css.sectionHeading}>
        ⚠ {fs.workSlipHeading[lang]} ({slip.openFaults.length})
      </h3>
      <ul class={css.list}>
        {slip.openFaults.map((f) => (
          <li key={f.id} class={css.item}>
            <div class={css.itemTitle}>
              {f.mark ? `${f.mark}: ` : ''}
              {f.description}
            </div>
            <p class={css.blocked}>
              {f.status}
              {f.dueDate ? ` · ${fs.duePrefix[lang]}${formatIsoDate(f.dueDate)}` : ''}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
