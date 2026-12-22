import type { ConstructionProject, ContractStage, SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { addTerm, openFaults, paise, pay, paymentState, removeTerm, rupees } from './contract.ts';
import { contractText } from './contractStrings.ts';
import { formatInr, formatSiteDate, localTodayIso } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
export interface ContractProps {
  project: ConstructionProject;
  site: SiteManagement;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>;
}
function TermsForm({ lang, project, site, busy, onUpdateSite }: ContractProps) {
  const t = (k: string) => contractText(k, lang);
  const [error, say] = useState('');
  async function save(form: HTMLFormElement) {
    const data = new FormData(form),
      amount = paise(String(data.get('amount'))),
      name = String(data.get('name')).trim();
    const stageIds = data.getAll('links').map(String);
    if (!amount || !name || !stageIds.length) return say(t('invalid'));
    const term = {
      id: crypto.randomUUID(),
      name,
      stageIds,
      partIds: data.getAll('part').map(String),
      amountPaise: String(amount),
    };
    try {
      await onUpdateSite((prev) => addTerm(prev, term));
      form.reset();
      say('');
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
function PayForm({
  term,
  site,
  lang,
  busy,
  onUpdateSite,
}: ContractProps & { term: ContractStage }) {
  const { due, remaining } = paymentState(site, term),
    t = (k: string) => contractText(k, lang);
  const [error, say] = useState('');
  async function save(form: HTMLFormElement) {
    const data = new FormData(form),
      amount = String(data.get('amount')),
      date = String(data.get('date')),
      reason = String(data.get('reason') ?? '');
    const sum = paise(amount);
    if (!sum || sum > remaining || !date) return say(t('money'));
    if (!due && !reason.trim()) return say(t('reason'));
    const input = { id: crypto.randomUUID(), date, amount, reason };
    try {
      await onUpdateSite((prev) => pay(prev, term.id, input));
      form.reset();
      say('');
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
        {t('date')}
        <input
          name="date"
          required
          type="date"
          class={css.dateInput}
          defaultValue={localTodayIso()}
        />
      </label>
      <label>
        {t('amountPaid')}
        <input name="amount" class={css.inputLarge} required inputMode="decimal" />
      </label>
      {!due && (
        <label>
          {t('reason')}
          <input name="reason" required maxLength={500} class={css.inputLarge} />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>
        {t('record')}
      </Button>
    </form>
  );
}
function StageCard(props: ContractProps & { term: ContractStage }) {
  const { term, site, lang, project } = props,
    t = (k: string) => contractText(k, lang);
  const { entries, state, due, paid, remaining } = paymentState(site, term);
  const [error, say] = useState('');
  async function remove() {
    if (!window.confirm(t('removeAsk'))) return;
    try {
      await props.onUpdateSite((prev) => removeTerm(prev, term.id));
    } catch {
      say(t('saveError'));
    }
  }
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
      {!due && remaining > 0n && <p>{t('pending')}</p>}
      {issues.map((f, i) => (
        <p key={i}>
          {t('wait')} {f.description}
        </p>
      ))}
      {entries.map((e) => (
        <p key={e.id}>
          {formatSiteDate(e.date, lang)} · {formatInr(e.amount)}{' '}
          {e.earlyReason && ` · ${e.earlyReason}`}
        </p>
      ))}
      {remaining > 0n && <PayForm {...props} />}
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
  return (
    <details class={css.summaryPanel}>
      <summary class={css.summaryPanelTitle}>{contractText('title', lang)}</summary>
      {site.contractStages?.map((term) => (
        <StageCard key={term.id} {...props} term={term} />
      ))}
      {site.stages.length ? <TermsForm {...props} /> : <p>{contractText('empty', lang)}</p>}
    </details>
  );
}
