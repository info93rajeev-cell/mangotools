import { Button } from '../../../primitives/Button.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { paise } from './contract.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import type { Owed } from './owed.ts';
import page from './ownerPage.module.css';
import { money } from './savedLine.ts';
import type { SiteLanguage } from './siteStrings.ts';

/** Each person and shop still to be paid, with the way to pay them. */
export function OwedList({
  rows,
  lang,
  onPay,
}: {
  rows: readonly Owed[];
  lang: SiteLanguage;
  onPay: (row: Owed) => void;
}) {
  return (
    <section class={page.card} aria-labelledby="owed-heading">
      <h3 id="owed-heading">
        <CardIcon name="users" />
        {mt.whoIsOwed[lang]}
      </h3>
      {!rows.length && <p class={page.muted}>{mt.nothingOwed[lang]}</p>}
      {rows.map((row) => (
        <p key={`${row.who}-${row.key}`} class={page.payLine} data-owed={row.who}>
          <span>{row.name}</span>
          <span class={page.rowButtons}>
            <strong>{money(paise(row.amount) ?? 0n)}</strong>
            <Button
              size="sm"
              aria-label={`${mt.give[lang]}: ${row.name}`}
              onClick={() => onPay(row)}
            >
              {mt.give[lang]}
            </Button>
          </span>
        </p>
      ))}
    </section>
  );
}
