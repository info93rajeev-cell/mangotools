import page from './ownerPage.module.css';
import { TRADES } from './siteSlip.ts';
import { siteSlipStrings as sl } from './siteSlipStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import flowCss from './stageFlow.module.css';

/** Whose job it is. Pressing the chosen one again takes the choice back. */
export function TradeChips({
  value,
  lang,
  onPick,
}: {
  value: string;
  lang: SiteLanguage;
  onPick: (trade: string) => void;
}) {
  return (
    <fieldset class={flowCss.chipSet}>
      <legend>{sl.tradePick[lang]}</legend>
      <div class={page.chips}>
        {TRADES.map((trade) => (
          <button
            key={trade}
            type="button"
            aria-pressed={value === trade}
            onClick={() => onPick(value === trade ? '' : trade)}
          >
            {sl.trades[trade][lang]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
