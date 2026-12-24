import type { ConstructionProject, ContractStage, SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { proofText } from './BillPayments.tsx';
import { ContractorOther } from './ContractorOther.tsx';
import { ContractStatementButton } from './ContractStatement.tsx';
import { addTerm, openFaults, paise, paymentState, removeTerm, rupees } from './contract.ts';
import { contractText } from './contractStrings.ts';
import { advances, payable, payStage, promises, reductions } from './extraWork.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { PaymentForm } from './PaymentForm.tsx';
import { useSay } from './SavedNotice.tsx';
import { savedLine } from './savedLine.ts';
import { formatInr, formatSiteDate } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { stagePartProgress } from './stageParts.ts';
export interface ContractProps {
  project: ConstructionProject;
  site: SiteManagement;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>;
}
function TermsForm({
  lang,
  project,
  site,
  busy,
  onUpdateSite,
  onDone,
}: ContractProps & { onDone: () => void }) {
  const t = (k: string) => contractText(k, lang);
  const [error, say] = useState('');
  const sayLine = useSay();
  async function save(form: HTMLFormElement) {
    const data = new FormData(form),
      amount = paise(String(data.get('amount'))),
      name = String(data.get('name')).trim();
    const stageIds = data.getAll('links').map(String);
    if (!name) return say(t('noName'));
    if (!amount) return say(t('badAmount'));
    if (!stageIds.length) return say(t('noStage'));
    const term = {
      id: crypto.randomUUID(),
      name,
      stageIds,
      partIds: data.getAll('part').map(String),
      amountPaise: String(amount),
    };
    try {
      await onUpdateSite((prev) => addTerm(prev, term));
      sayLine(savedLine(lang, name, rupees(amount)));
      onDone();
    } catch {
      say(t('saveError'));
    }
  }
  return (
    <form
      class={css.summaryPanel}
      onSubmit={(e) => {
        e.preventDefault();
        void save(e.currentTarget);
      }}
    >
      <label>
        {t('name')}
        <input class={css.inputLarge} name="name" required maxLength={160} />
      </label>
      <label>
        {t('amount')}
        <input class={css.inputLarge} name="amount" required inputMode="decimal" />
      </label>
      <details>
        <summary>{t('link')}</summary>
        {site.stages.map((stage) => (
          <p key={stage.id}>
            <label>
              <input type="checkbox" name="links" value={stage.id} />{' '}
              {stageFullName(stage, lang, site.role)}
            </label>
          </p>
        ))}
      </details>
      {!!project.buildModel?.parts.length && (
        <details>
          <summary>{t('parts')}</summary>
          {project.buildModel.parts.map((part) => (
            <p key={part.id}>
              <label>
                <input type="checkbox" name="part" value={part.id} /> {part.mark} · {part.level}
              </label>
            </p>
          ))}
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>
        {t('add')}
      </Button>
    </form>
  );
}
function StageCard(props: ContractProps & { term: ContractStage }) {
  const { term, site, lang, project } = props,
    t = (k: string) => contractText(k, lang);
  const { entries, state, due, paid, remaining } = paymentState(site, term);
  const [error, say] = useState('');
  const [paying, setPaying] = useState(false);
  async function remove() {
    if (!window.confirm(t('removeAsk'))) return;
    try {
      await props.onUpdateSite((prev) => removeTerm(prev, term.id));
    } catch {
      say(t('saveError'));
    }
  }
  const unmatched = site.stages
    .filter((s) => term.stageIds.includes(s.id) && s.status === 'done')
    .reduce((sum, s) => sum + (stagePartProgress(project, s)?.pending.length ?? 0), 0);
  const issues = openFaults(term, project.buildModel, project.memberLinks);
  return (
    <section class={css.summaryPanel}>
      <h4>
        {term.name} · {t(state)}
      </h4>
      <p>
        {t('amount')} {formatInr(rupees(BigInt(term.amountPaise)))} · {t('paidSum')}{' '}
        {formatInr(rupees(paid))} · {t('left')} {formatInr(rupees(remaining))}
      </p>
      <p>
        {site.stages
          .filter((s) => term.stageIds.includes(s.id))
          .map((s) => stageFullName(s, lang, site.role))
          .join(' · ')}
      </p>
      {!due && remaining > 0n && payable(site, remaining) > 0n && <p>{t('pending')}</p>}
      {remaining > 0n && payable(site, remaining) === 0n && (
        <p role="note">{(advances(site) > 0n ? mt.settledByAdvance : mt.settledByCut)[lang]}</p>
      )}
      {unmatched > 0 && (
        <p role="note">
          ⚠ {unmatched} {t('partsOpen')}
        </p>
      )}
      {issues.map((f, i) => (
        <p key={i}>
          {t('wait')} {f.description}
        </p>
      ))}
      {entries.map((e) => (
        <p key={e.id}>
          {formatSiteDate(e.date, lang)} · {formatInr(e.amount)}{' '}
          {proofText(e, lang) && ` · ${proofText(e, lang)}`}
          {e.earlyReason && ` · ${e.earlyReason}`}
        </p>
      ))}
      {payable(site, remaining) > 0n && !paying && (
        <Button variant="secondary" disabled={props.busy} onClick={() => setPaying(true)}>
          {t('record')}
        </Button>
      )}
      {paying && (
        <PaymentForm
          lang={lang}
          busy={props.busy}
          remaining={payable(site, remaining)}
          what={term.name}
          needsReason={!due}
          onClose={() => setPaying(false)}
          onPay={(payment) => props.onUpdateSite((prev) => payStage(prev, term.id, payment))}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {!entries.length && (
        <Button variant="ghost" disabled={props.busy} onClick={() => void remove()}>
          {t('remove')}
        </Button>
      )}
    </section>
  );
}
export function ContractPanel(props: ContractProps) {
  const { lang, site } = props;
  const [adding, setAdding] = useState(!site.contractStages?.length);
  return (
    <section class={css.summaryPanel}>
      <h3 class={css.summaryPanelTitle}>{contractText('title', lang)}</h3>
      <ContractStatementButton {...props} />
      {reductions(site) + advances(site) > 0n && (
        <p role="note">
          {reductions(site) > 0n &&
            `${contractText('cut', lang)} ${formatInr(rupees(reductions(site)))} · `}
          <strong>
            {contractText('leftInAll', lang)} {formatInr(rupees(promises(site).total))}
          </strong>
        </p>
      )}
      {promises(site).overpaid > 0n && (
        <p role="alert">
          ⚠ {contractText('overpaid', lang)} {formatInr(rupees(promises(site).overpaid))}
        </p>
      )}
      {site.contractStages?.map((term) => (
        <StageCard key={term.id} {...props} term={term} />
      ))}
      <ContractorOther {...props} />
      {!site.stages.length && <p>{contractText('empty', lang)}</p>}
      {site.stages.length > 0 && adding && <TermsForm {...props} onDone={() => setAdding(false)} />}
      {site.stages.length > 0 && !adding && (
        <div>
          <Button icon="plus" onClick={() => setAdding(true)}>
            {contractText('add', lang)}
          </Button>
        </div>
      )}
    </section>
  );
}
