import type { BuildModel, BuildPart, PartFault } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { FaultCreateForm, faultErrText } from './FaultCreateForm.tsx';
import { formatIsoDate, todayIsoDate } from './modelActions.ts';
import { faultActionText, faultStatusText, partFaultStrings as fs } from './partFaultStrings.ts';
import css from './partFaults.module.css';
import { closePartFault, faultsForPart, markFaultFixed, reopenPartFault } from './partFaults.ts';
import { PhotoList } from './StepPhotos.tsx';

function FaultActionPanel({
  fault,
  mode,
  lang,
  busy,
  onSave,
  onDone,
}: {
  fault: PartFault;
  mode: 'fix' | 'close' | 'reopen';
  lang: SiteLanguage;
  busy: boolean;
  onSave: (fn: (m: BuildModel) => BuildModel) => Promise<void>;
  onDone: () => void;
}) {
  const [by, setBy] = useState('');
  const [date, setDate] = useState(() => todayIsoDate());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const submit = async (e: Event) => {
    e.preventDefault();
    setError('');
    try {
      await onSave((m) => {
        if (mode === 'fix') return markFaultFixed(m, fault.id, { date, by, note });
        if (mode === 'close') return closePartFault(m, fault.id, { date, by, note });
        return reopenPartFault(m, fault.id, { date, by, reason: note });
      });
      onDone();
    } catch (err) {
      setError(faultErrText(err, lang));
    }
  };

  return (
    <form class={css.form} onSubmit={(e) => void submit(e)}>
      <label class={css.field}>
        {mode === 'close' ? fs.checkerLabel[lang] : fs.byLabel[lang]}
        <input
          class={css.input}
          type="text"
          value={by}
          onInput={(e) => setBy(e.currentTarget.value)}
        />
      </label>
      <label class={css.field}>
        {fs.dateLabel[lang]}
        <input
          class={css.input}
          type="date"
          value={date}
          onInput={(e) => setDate(e.currentTarget.value)}
        />
      </label>
      <label class={css.field}>
        {mode === 'reopen' ? fs.reasonLabel[lang] : fs.noteLabel[lang]}
        <input
          class={css.input}
          type="text"
          value={note}
          onInput={(e) => setNote(e.currentTarget.value)}
        />
      </label>
      {error && (
        <p class={css.error} role="alert">
          {error}
        </p>
      )}
      <div class={css.row}>
        <button type="submit" class={css.btn} disabled={busy}>
          {mode === 'fix'
            ? fs.markFixedBtn[lang]
            : mode === 'close'
              ? fs.closeBtn[lang]
              : fs.reopenBtn[lang]}
        </button>
        <button type="button" class={css.btn} onClick={onDone}>
          {fs.cancelBtn[lang]}
        </button>
      </div>
    </form>
  );
}

function FaultCard({
  fault,
  lang,
  busy,
  onSave,
}: {
  fault: PartFault;
  lang: SiteLanguage;
  busy: boolean;
  onSave: (fn: (m: BuildModel) => BuildModel) => Promise<void>;
}) {
  const [mode, setMode] = useState<'fix' | 'close' | 'reopen' | null>(null);
  const cardCls =
    fault.status === 'closed'
      ? `${css.card} ${css.cardClosed}`
      : fault.status === 'fixed'
        ? `${css.card} ${css.cardFixed}`
        : css.card;
  const badgeCls =
    fault.status === 'closed'
      ? `${css.badge} ${css.badgeClosed}`
      : fault.status === 'fixed'
        ? `${css.badge} ${css.badgeFixed}`
        : css.badge;
  return (
    <li class={cardCls}>
      <div class={css.header}>
        <span class={badgeCls}>
          {fault.status === 'open' ? '⚠ ' : ''}
          {faultStatusText(fault.status, lang)}
        </span>
        {fault.dueDate && (
          <span class={css.meta}>
            {fs.duePrefix[lang]}
            {formatIsoDate(fault.dueDate, lang)}
          </span>
        )}
      </div>
      <strong>{fault.description}</strong>
      {fault.assignee && (
        <p class={css.meta}>
          {fs.assigneePrefix[lang]}
          {fault.assignee}
        </p>
      )}
      {fault.photos?.length ? <PhotoList photos={fault.photos} lang={lang} /> : null}
      <div class={css.row}>
        {fault.status === 'open' && (
          <button type="button" class={css.btn} onClick={() => setMode('fix')}>
            {fs.markFixedBtn[lang]}
          </button>
        )}
        {fault.status === 'fixed' && (
          <button type="button" class={css.btn} onClick={() => setMode('close')}>
            {fs.closeBtn[lang]}
          </button>
        )}
        {fault.status !== 'open' && (
          <button type="button" class={css.btn} onClick={() => setMode('reopen')}>
            {fs.reopenBtn[lang]}
          </button>
        )}
      </div>
      {mode && (
        <FaultActionPanel
          fault={fault}
          mode={mode}
          lang={lang}
          busy={busy}
          onSave={onSave}
          onDone={() => setMode(null)}
        />
      )}
      <details>
        <summary class={css.meta}>
          {fs.historyHeading[lang]} ({fault.history.length})
        </summary>
        <ul class={css.history}>
          {fault.history.map((evt) => (
            <li key={evt.id}>
              <b>{formatIsoDate(evt.date, lang)}</b> · {faultActionText(evt.action, lang)}
              {evt.by ? ` · ${evt.by}` : ''}
              {evt.note ? ` — ${evt.note}` : ''}
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

export function PartFaultsPanel({
  part,
  faults,
  lang,
  busy,
  onUpdateModel,
}: {
  part: BuildPart;
  faults: readonly PartFault[] | undefined;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateModel: (fn: (m: BuildModel) => BuildModel) => Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const partFaults = faultsForPart(faults, part.id);
  const openCount = partFaults.filter((f) => f.status !== 'closed').length;
  return (
    <section class={css.section} aria-label={fs.sectionHeading[lang]}>
      <div class={css.header}>
        <h3 class={css.heading}>
          {fs.sectionHeading[lang]} {openCount > 0 ? `(${openCount})` : ''}
        </h3>
        {!formOpen && (
          <button
            type="button"
            class={`${css.btn} ${css.btnDanger}`}
            onClick={() => setFormOpen(true)}
          >
            {fs.reportBtn[lang]}
          </button>
        )}
      </div>
      {formOpen && (
        <FaultCreateForm
          part={part}
          lang={lang}
          busy={busy}
          onSave={onUpdateModel}
          onCancel={() => setFormOpen(false)}
        />
      )}
      {partFaults.length > 0 && (
        <ul class={css.cardList}>
          {partFaults.map((fault) => (
            <FaultCard
              key={fault.id}
              fault={fault}
              lang={lang}
              busy={busy}
              onSave={onUpdateModel}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
