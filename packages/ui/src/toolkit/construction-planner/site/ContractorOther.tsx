import { Button } from '../../../primitives/Button.tsx';
import { billState } from './billPayments.ts';
import type { ContractProps } from './ContractPanel.tsx';
import { advances, countAsAdvance, hasAgreement, otherContractorPayments } from './extraWork.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { useSay } from './SavedNotice.tsx';
import { money, savedLine } from './savedLine.ts';
import { formatInr, formatSiteDate } from './siteFormat.ts';

/** Contractor money outside the agreed stages: advances, and older entries not yet counted. */
export function ContractorOther({ site, lang, busy, onUpdateSite }: ContractProps) {
  const say = useSay();
  const given = advances(site);
  const others = otherContractorPayments(site);
  if (!hasAgreement(site) || (!given && !others.length)) return null;
  const total = others.reduce((sum, e) => sum + billState(e).paid, 0n);
  return (
    <section class={page.card} data-contractor-other="">
      {given > 0n && (
        <p class={page.payLine}>
          <span>{mt.advanceGiven[lang]}</span>
          <strong>{money(given)}</strong>
        </p>
      )}
      {others.length > 0 && (
        <>
          <p class={page.payLine}>
            <span>{mt.contractorOther[lang]}</span>
            <strong>{money(total)}</strong>
          </p>
          <p class={page.muted}>{mt.contractorOtherNote[lang]}</p>
          {others.map((e) => {
            const unpaid = billState(e).remaining > 0n;
            return (
              <p key={e.id} class={page.payLine}>
                <span>
                  {formatSiteDate(e.date, lang)} · {e.description} · {formatInr(e.amount)}
                </span>
                {unpaid ? (
                  <span class={page.muted}>{mt.payRestFirst[lang]}</span>
                ) : (
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void onUpdateSite((prev) => countAsAdvance(prev, e.id)).then(() =>
                        say(
                          savedLine(lang, `${mt.advanceNoStage[lang]}, ${e.description}`, e.amount),
                        ),
                      )
                    }
                  >
                    {mt.countAdvance[lang]}
                  </Button>
                )}
              </p>
            );
          })}
        </>
      )}
    </section>
  );
}
