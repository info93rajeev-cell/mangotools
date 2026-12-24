import type { SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { BillPayments } from './BillPayments.tsx';
import { ContractorDoor } from './ContractorDoor.tsx';
import { draftKey } from './entryDrafts.ts';
import { materialName, unitName } from './materialNames.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { type Payee, shopBills, unpaidExpenses } from './owed.ts';
import page from './ownerPage.module.css';
import { PaymentForm } from './PaymentForm.tsx';
import { paymentStrings as ps } from './paymentStrings.ts';
import { SiteExpenseForm } from './SiteExpenseForm.tsx';
import { money } from './savedLine.ts';
import { payShop, type Shop } from './shopPayment.ts';
import type { SiteLedgerWorkerSummary } from './siteEngineSchemas.ts';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { WagePaymentForm } from './WagePaymentForm.tsx';

export interface Door {
  who: Payee | null;
  /** The worker chosen from the list of dues. */
  key?: string | undefined;
}

export interface DoorProps {
  projectId: string;
  site: SiteManagement;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>;
}

const PAYEES: readonly [Payee, 'whoWorker' | 'whoShop' | 'whoContractor' | 'whoOther'][] = [
  ['worker', 'whoWorker'],
  ['shop', 'whoShop'],
  ['contractor', 'whoContractor'],
  ['other', 'whoOther'],
];

function ShopPayment({
  shop,
  lang,
  busy,
  onUpdateSite,
}: Pick<DoorProps, 'lang' | 'busy' | 'onUpdateSite'> & { shop: Shop }) {
  const [open, setOpen] = useState(false);
  if (shop.bills.length < 2 || !shop.name) return null;
  if (!open)
    return (
      <Button size="sm" disabled={busy} onClick={() => setOpen(true)}>
        {ps.payShop[lang]}
      </Button>
    );
  return (
    <PaymentForm
      lang={lang}
      busy={busy}
      what={shop.name}
      shop={shop}
      remaining={shop.due}
      onClose={() => setOpen(false)}
      onPay={async (part) => {
        let applied = false;
        await onUpdateSite((prev) => {
          const next = payShop(prev, shop, part);
          applied = !!next;
          return next ?? prev;
        });
        if (!applied) throw new Error('shop-changed');
      }}
    />
  );
}

function ShopDoor({ site, lang, busy, onUpdateSite }: DoorProps) {
  const shops = shopBills(site);
  if (!shops.length) return <p class={page.muted}>{mt.noShopDues[lang]}</p>;
  return (
    <>
      {shops.map((shop) => (
        <section key={shop.name} class={page.card} data-shop={shop.name}>
          <h3>
            {shop.name || mt.noShopName[lang]} · {money(shop.due)}
          </h3>
          <ShopPayment {...{ shop, lang, busy, onUpdateSite }} />
          {shop.bills.map((bill) => (
            <div key={bill.id}>
              <p class={page.muted}>
                {materialName(bill.material, lang)} {bill.quantity} {unitName(bill.unit, lang)} ·{' '}
                {formatSiteDate(bill.date, lang)}
              </p>
              <BillPayments
                list="materials"
                shopDue={shop.due}
                bill={bill}
                lang={lang}
                busy={busy}
                onUpdateSite={onUpdateSite}
              />
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

function OtherDoor(props: DoorProps & { onWorker: () => void; onClose: () => void }) {
  const { site, lang, busy, onUpdateSite } = props;
  const bills = unpaidExpenses(site);
  return (
    <>
      {bills.length > 0 && (
        <section class={page.card}>
          <h3>{mt.otherBills[lang]}</h3>
          {bills.map((bill) => (
            <div key={bill.id}>
              <p class={page.muted}>
                {bill.description} · {formatSiteDate(bill.date, lang)}
              </p>
              <BillPayments
                list="expenses"
                bill={bill}
                lang={lang}
                busy={busy}
                onUpdateSite={onUpdateSite}
              />
            </div>
          ))}
        </section>
      )}
      <SiteExpenseForm
        draftId={draftKey(props.projectId, 'expense')}
        {...props}
        todayIso={localTodayIso()}
      />
    </>
  );
}

/** One door for every rupee given: first say who got it, then only the right form opens. */
export function WhoPaid({
  door,
  onDoor,
  summaries,
  ...props
}: DoorProps & {
  door: Door;
  onDoor: (door: Door) => void;
  summaries: readonly SiteLedgerWorkerSummary[] | null;
}) {
  const { site, lang } = props;
  const toWorker = () => onDoor({ who: 'worker' });
  /** After a save the form goes away, so a phone shows the totals again. */
  const close = () => onDoor({ who: null });
  return (
    <div class={page.stack} data-who-paid="">
      <section class={page.card} aria-labelledby="who-paid-heading">
        <h3 id="who-paid-heading">
          <CardIcon name="coins" />
          {mt.who[lang]}
        </h3>
        <div class={page.chips}>
          {PAYEES.map(([who, label]) => (
            <button
              key={who}
              type="button"
              data-payee={who}
              aria-pressed={door.who === who}
              onClick={() => onDoor({ who: door.who === who ? null : who })}
            >
              {mt[label][lang]}
            </button>
          ))}
        </div>
        {door.who === 'worker' && !site.workers.length && (
          <p class={page.muted}>{mt.noWorkers[lang]}</p>
        )}
      </section>
      {door.who === 'worker' && site.workers.length > 0 && (
        <WagePaymentForm
          key={door.key ?? ''}
          draftId={draftKey(props.projectId, 'moneyWage', door.key)}
          {...props}
          summaries={summaries}
          workerId={door.key}
          onClose={close}
        />
      )}
      {door.who === 'shop' && <ShopDoor {...props} />}
      {door.who === 'contractor' && (
        <ContractorDoor {...props} onWorker={toWorker} onClose={close} />
      )}
      {door.who === 'other' && <OtherDoor {...props} onWorker={toWorker} onClose={close} />}
    </div>
  );
}
