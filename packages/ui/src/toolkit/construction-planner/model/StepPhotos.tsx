import { useRef, useState } from 'preact/hooks';
import { Icon } from '../../../primitives/Icon.tsx';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { targetSize } from './photoSize.ts';
import { photoText } from './photoStrings.ts';
import css from './stepPhotos.module.css';

async function preparePhoto(file: File) {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') throw Error('IMAGE');
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = targetSize(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw Error('CANVAS');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // A new JPEG encodes only the rotated pixels. Never persist source files, names or EXIF.
    const url = canvas.toDataURL('image/jpeg', 0.84);
    if (!url.startsWith('data:image/jpeg;base64,')) throw Error('ENCODE');
    return url.slice(url.indexOf(',') + 1);
  } finally {
    bitmap.close();
  }
}
export function usePhotoDraft(initial: readonly string[] = []) {
  const [photos, setPhotos] = useState<string[]>([...initial]);
  const [reading, setReading] = useState(false);
  const [error, message] = useState('');
  const lock = useRef(false);
  async function add(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (lock.current || !files.length) return;
    if (files.length + photos.length > 3) return message('limit');
    lock.current = true;
    setReading(true);
    message('');
    try {
      const next = [...photos];
      for (const file of files) next.push(await preparePhoto(file));
      setPhotos(next);
    } catch {
      message('invalid');
    } finally {
      lock.current = false;
      setReading(false);
    }
  }
  function remove(i: number) {
    setPhotos(photos.filter((_, index) => index !== i));
    message('');
  }
  function clear() {
    setPhotos([]);
    message('');
  }
  return { photos, reading, error, add, remove, clear };
}
type Draft = ReturnType<typeof usePhotoDraft>;
export function PhotoList({
  photos,
  lang,
  remove,
}: {
  photos: string[];
  lang: SiteLanguage;
  remove?: (i: number) => void;
}) {
  return (
    <div class={css.photos}>
      {photos.map((v, i) => (
        <div key={i}>
          <details>
            <summary>
              {photoText('photo', lang)} {i + 1}
              <img src={`data:image/jpeg;base64,${v}`} alt="" loading="lazy" />
            </summary>
          </details>
          {remove && (
            <button type="button" onClick={() => remove(i)}>
              {photoText('remove', lang)} {i + 1}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
export function PhotoPicker({
  title,
  draft,
  lang,
  busy,
}: {
  title?: string;
  draft: Draft;
  lang: SiteLanguage;
  busy: boolean;
}) {
  const t = (k: string) => photoText(k, lang);
  return (
    <fieldset class={css.picker} disabled={busy || draft.reading}>
      <legend>{title ?? t('title')}</legend>
      <p>{t('local')}</p>
      {draft.photos.length < 3 && (
        <div class={css.choices}>
          <label class={css.choice}>
            <Icon name="camera" />
            <span>{t('camera')}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => void draft.add(e.currentTarget)}
            />
          </label>
          <label class={css.choice}>
            <Icon name="images" />
            <span>{t('gallery')}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => void draft.add(e.currentTarget)}
            />
          </label>
        </div>
      )}
      {draft.reading && <p role="status">{t('busy')}</p>}
      {draft.error && <p role="alert">{t(draft.error)}</p>}
      <PhotoList photos={draft.photos} lang={lang} remove={draft.remove} />
    </fieldset>
  );
}
