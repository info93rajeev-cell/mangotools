import type { BuildModel } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import css from '../placement.module.css';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { floorLabel } from '../site/stageStrings.ts';
import { addTypedRoom } from './roomPlaces.ts';
import { workText } from './roomWorkStrings.ts';

/** For a house without a drawing the app can read: a room name and its floor are enough. */
export function AddRoom({
  lang,
  storeys,
  onAdd,
}: {
  lang: SiteLanguage;
  storeys: number;
  onAdd: (change: (model: BuildModel | undefined) => BuildModel) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [level, setLevel] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setError('');
    setBusy(true);
    try {
      await onAdd((model) => addTypedRoom(model, name, level));
      setName('');
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      const known: Record<string, string> = { ROOM_SAME: 'roomSame', ROOM_NAME: 'roomEmpty' };
      setError(workText(known[code] ?? 'failed', lang));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div data-add-room="">
      <p>{workText('noDrawingHint', lang)}</p>
      <div class={css.inputs}>
        <label>
          {workText('roomName', lang)}
          <input
            type="text"
            maxLength={80}
            placeholder={workText('roomNameHint', lang)}
            value={name}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </label>
        <label>
          {workText('floorPick', lang)}
          <select value={level} onChange={(e) => setLevel(Number(e.currentTarget.value))}>
            {Array.from({ length: storeys }, (_, n) => (
              <option key={n} value={n}>
                {floorLabel(n, lang)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Button type="button" variant="secondary" disabled={busy} onClick={() => void save()}>
        {workText('addRoom', lang)}
      </Button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
