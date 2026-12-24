import { cementAge, type MaterialMovement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { photoError } from '../model/photoStrings.ts';
import { PhotoList, PhotoPicker, usePhotoDraft } from '../model/StepPhotos.tsx';
import { selectText as t } from './selectionStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';

const empty = { brand: '', grade: '', week: '', year: '' };
function receipt(entry: MaterialMovement, fields: typeof empty, photos: string[]) {
  if (entry.kind !== 'received') return entry;
  const { week, year } = fields,
    brand = fields.brand.trim(),
    grade = fields.grade.trim();
  const cement = /^(cement|सीमेंट)$/i.test(entry.material);
  const dated = cement && !!(week || year);
  if (
    dated &&
    (!/^\d{1,2}$/.test(week) ||
      !/^\d{4}$/.test(year) ||
      !cementAge(Number(week), Number(year), entry.date))
  )
    return null;
  return {
    ...entry,
    ...(brand && { brand }),
    ...(grade && { grade }),
    ...(photos.length && { photos: [...photos] }),
    ...(dated && { manufactureWeek: Number(week), manufactureYear: Number(year) }),
  };
}
function fieldsOf(entry: MaterialMovement | undefined): typeof empty {
  return {
    brand: entry?.brand ?? '',
    grade: entry?.grade ?? '',
    week: String(entry?.manufactureWeek ?? ''),
    year: String(entry?.manufactureYear ?? ''),
  };
}

export function useReceipt(
  lang: SiteLanguage,
  onSave: (entry: MaterialMovement) => Promise<void>,
  initial?: MaterialMovement,
) {
  const draft = usePhotoDraft(initial?.photos);
  const [fields, set] = useState(() => fieldsOf(initial)),
    [saving, save] = useState(false);
  async function submit(entry: MaterialMovement) {
    const next = receipt(entry, fields, draft.photos);
    if (!next) return t('bad', lang);
    save(true);
    try {
      await onSave(next);
      set(empty);
      draft.clear();
      return '';
    } catch (e) {
      return photoError(e, lang);
    } finally {
      save(false);
    }
  }
  return { fields, set, draft, submit, busy: saving || draft.reading };
}
export function ReceiptFields({
  lang,
  busy,
  material,
  form,
}: {
  lang: SiteLanguage;
  busy: boolean;
  material: string;
  form: ReturnType<typeof useReceipt>;
}) {
  function field(k: keyof typeof empty) {
    const numeric = k === 'week' || k === 'year';
    return (
      <label>
        {t(k, lang)}
        <input
          class={css.inputLarge}
          value={form.fields[k]}
          maxLength={numeric ? 4 : 160}
          inputMode={numeric ? 'numeric' : 'text'}
          onInput={(e) => {
            const v = e.currentTarget.value;
            form.set((prev) => ({ ...prev, [k]: v }));
          }}
        />
      </label>
    );
  }
  return (
    <div>
      <div class={css.stageInputsGrid}>
        {field('brand')}
        {field('grade')}
      </div>
      {/^(cement|सीमेंट)$/i.test(material.trim()) && (
        <>
          <div class={css.stageInputsGrid}>
            {field('week')}
            {field('year')}
          </div>
          <p>{t('why', lang)}</p>
        </>
      )}
      <PhotoPicker draft={form.draft} lang={lang} busy={busy} title={t('photos', lang)} />
    </div>
  );
}
export function ReceiptHistory({
  entry: e,
  lang,
}: {
  entry: MaterialMovement;
  lang: SiteLanguage;
}) {
  if (e.kind !== 'received') return null;
  const age =
    e.manufactureWeek && e.manufactureYear
      ? cementAge(e.manufactureWeek, e.manufactureYear, e.date)
      : null;
  return (
    <>
      {e.brand && (
        <p>
          {t('brand', lang)} · {e.brand}
        </p>
      )}
      {e.grade && (
        <p>
          {t('grade', lang)} · {e.grade}
        </p>
      )}
      {age && (
        <p>
          {e.manufactureYear} W{e.manufactureWeek} · {t('age', lang)} · {age.youngest}–{age.oldest}
        </p>
      )}
      {e.photos?.length ? <PhotoList lang={lang} photos={e.photos} /> : null}
    </>
  );
}
