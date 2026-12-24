import type { BuildModel, BuildPart } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { todayIsoDate } from './modelActions.ts';
import { partFaultStrings as fs } from './partFaultStrings.ts';
import css from './partFaults.module.css';
import { createPartFault } from './partFaults.ts';
import { PhotoPicker, usePhotoDraft } from './StepPhotos.tsx';

export function faultErrText(err: unknown, lang: SiteLanguage): string {
  const code = err instanceof Error ? err.message : '';
  if (code === 'FAULT_DESCRIPTION_REQUIRED') return fs.errDescription[lang];
  if (code === 'FAULT_CHECKER_REQUIRED') return fs.errChecker[lang];
  if (code === 'FAULT_SAME_PERSON') return fs.errSamePerson[lang];
  if (code === 'FAULT_REASON_REQUIRED') return fs.errReason[lang];
  return code || fs.errDescription[lang];
}

export function FaultCreateForm({
  part,
  lang,
  busy,
  onSave,
  onCancel,
}: {
  part: BuildPart;
  lang: SiteLanguage;
  busy: boolean;
  onSave: (fn: (m: BuildModel) => BuildModel) => Promise<void>;
  onCancel: () => void;
}) {
  const draft = usePhotoDraft();
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [by, setBy] = useState('');
  const [error, setError] = useState('');

  const submit = async (e: Event) => {
    e.preventDefault();
    if (!description.trim()) return setError(fs.errDescription[lang]);
    setError('');
    try {
      await onSave((m) =>
        createPartFault(m, {
          partId: part.id,
          roomId: part.roomIds[0],
          description,
          assignee,
          dueDate: dueDate || undefined,
          photos: draft.photos.length ? draft.photos : undefined,
          date: todayIsoDate(),
          by,
        }),
      );
      draft.clear();
      onCancel();
    } catch (err) {
      setError(faultErrText(err, lang));
    }
  };

  return (
    <form class={css.form} onSubmit={(e) => void submit(e)}>
      <label class={css.field}>
        {fs.descriptionLabel[lang]}
        <input
          class={css.input}
          type="text"
          value={description}
          placeholder={fs.descriptionPlaceholder[lang]}
          onInput={(e) => setDescription(e.currentTarget.value)}
        />
      </label>
      <label class={css.field}>
        {fs.assigneeLabel[lang]}
        <input
          class={css.input}
          type="text"
          value={assignee}
          placeholder={fs.assigneePlaceholder[lang]}
          onInput={(e) => setAssignee(e.currentTarget.value)}
        />
      </label>
      <label class={css.field}>
        {fs.dueDateLabel[lang]}
        <input
          class={css.input}
          type="date"
          value={dueDate}
          onInput={(e) => setDueDate(e.currentTarget.value)}
        />
      </label>
      <label class={css.field}>
        {fs.byLabel[lang]}
        <input
          class={css.input}
          type="text"
          value={by}
          onInput={(e) => setBy(e.currentTarget.value)}
        />
      </label>
      <PhotoPicker draft={draft} lang={lang} busy={busy} />
      {error && (
        <p class={css.error} role="alert">
          {error}
        </p>
      )}
      <div class={css.row}>
        <button
          type="submit"
          class={`${css.btn} ${css.btnDanger}`}
          disabled={busy || draft.reading}
        >
          {fs.saveBtn[lang]}
        </button>
        <button type="button" class={css.btn} onClick={onCancel}>
          {fs.cancelBtn[lang]}
        </button>
      </div>
    </form>
  );
}
