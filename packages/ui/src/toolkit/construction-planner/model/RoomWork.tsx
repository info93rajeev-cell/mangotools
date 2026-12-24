import type { BuildModel, BuildRoom, ConstructionProject } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import css from '../placement.module.css';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { floorLabel } from '../site/stageStrings.ts';
import { AddRoom } from './AddRoom.tsx';
import { isRoofLevel } from './modelStrings.ts';
import { partTitle } from './partLabels.ts';
import { RoomTasks } from './RoomWorkFields.tsx';
import { roomName } from './roomNames.ts';
import { canRemoveRoom, housePlaces, isPlace, removeTypedRoom } from './roomPlaces.ts';
import {
  applyRoomChanges,
  type ChoiceKey,
  type Choices,
  roomChanges,
  roomChoices,
} from './roomWork.ts';
import { kindsFor } from './roomWorkRules.ts';
import { workText } from './roomWorkStrings.ts';

interface Props {
  lang: SiteLanguage;
  model: BuildModel | undefined;
  update: (fn: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  storeys?: number | undefined;
  /** Open at once where this is the only thing on the page. */
  open?: boolean;
}
type EditorProps = Omit<Props, 'model'> & { model: BuildModel; places: BuildRoom[] };
const label = (room: BuildRoom, lang: SiteLanguage) =>
  isPlace(room.id)
    ? roomName(room, lang)
    : `${floorLabel(room.level, lang)} · ${roomName(room, lang)}`;
function useChoices(p: EditorProps, room: BuildRoom) {
  const [choices, set] = useState<Choices>(() => roomChoices(p.model, room.id));
  const [copies, repeat] = useState<string[]>([]);
  const [pending, ask] = useState<Awaited<ReturnType<typeof roomChanges>>>();
  const [status, message] = useState('');
  const [busy, wait] = useState(false);
  function edit(kind: ChoiceKey, data?: Record<string, string>) {
    set({ ...choices, [kind]: data });
    message('');
  }
  function copy(id: string, checked: boolean) {
    repeat(checked ? [...copies, id] : copies.filter((v) => v !== id));
    message('');
  }
  async function save() {
    if (busy) return;
    wait(true);
    message('');
    try {
      const change =
        pending ?? (await roomChanges(p.model, [room.id, ...copies], choices, p.places));
      if (change.removed.length && !pending) {
        ask(change);
        return;
      }
      await p.update((curr) => ({
        ...curr,
        buildModel: applyRoomChanges(curr.buildModel, change, !!pending),
      }));
      message('saved');
      repeat([]);
    } catch {
      message('failed');
    } finally {
      if (pending) ask(undefined);
      wait(false);
    }
  }
  return {
    choices,
    edit,
    copy,
    copies,
    save,
    pending,
    cancel: () => ask(undefined),
    busy,
    status,
    t: (k: string) => workText(k, p.lang),
  };
}
function Editor(p: EditorProps & { room: BuildRoom; others: BuildRoom[] }) {
  const form = useChoices(p, p.room);
  const { t, pending, status, busy } = form;
  const { room, model } = p;
  const vent = model.parts.some((part) => part.kind === 'vent' && part.level === room.level);
  return (
    <>
      <fieldset disabled={busy || !!pending}>
        <RoomTasks
          form={form}
          kinds={kindsFor(room)}
          room={room}
          hasVent={vent || !!form.choices.vent}
          lang={p.lang}
        />
        {!!p.others.length && (
          <details>
            <summary>{t('repeat')}</summary>
            <p>{t('warning')}</p>
            {p.others.map((r) => (
              <label key={r.id} class={css.confirm}>
                <input
                  type="checkbox"
                  checked={form.copies.includes(r.id)}
                  onChange={(e) => form.copy(r.id, e.currentTarget.checked)}
                />
                {label(r, p.lang)}
              </label>
            ))}
          </details>
        )}
        <Button type="button" onClick={() => void form.save()}>
          {t('save')}
        </Button>
      </fieldset>
      {pending && (
        <section role="alert">
          <strong>{t('remove')}</strong>
          <ul>
            {pending.removed.map((part) => (
              <li key={part.id}>
                {partTitle(part, model.rooms, p.lang)} · {t('steps')} {part.log.length}
              </li>
            ))}
          </ul>
          <Button type="button" disabled={busy} onClick={form.cancel}>
            {t('cancel')}
          </Button>
          <Button type="button" disabled={busy} onClick={() => void form.save()}>
            {t('yes')}
          </Button>
        </section>
      )}
      {status && <p role={status === 'failed' ? 'alert' : 'status'}>{t(status)}</p>}
    </>
  );
}

/** The level the roof work stands on: where roof parts already are, else above the last floor. */
function roofLevel(model: BuildModel | undefined, storeys: number | undefined): number {
  const levels = (model?.parts ?? []).map((part) => part.level);
  const found = levels.find((level) => isRoofLevel(level, model?.parts ?? []));
  const top = Math.max(0, ...(model?.rooms ?? []).map((room) => room.level));
  return found ?? storeys ?? top + 1;
}

export function RoomWork(p: Props) {
  const [id, choose] = useState('');
  const places = housePlaces(p.model, roofLevel(p.model, p.storeys));
  const model = p.model ?? { rooms: [], parts: [] };
  const rooms = [...model.rooms.filter((r) => r.level >= 0), ...places];
  const room = rooms.find((r) => r.id === id) ?? rooms[0];
  const change = (fn: (m: BuildModel | undefined) => BuildModel) =>
    p.update((curr) => ({ ...curr, buildModel: fn(curr.buildModel) }));
  /** The room just added is the one the person wants to fill in next. */
  const add = async (fn: (m: BuildModel | undefined) => BuildModel) => {
    let added = '';
    await change((m) => {
      const next = fn(m);
      added = next.rooms.at(-1)?.id ?? '';
      return next;
    });
    choose(added);
  };
  return (
    <details class={css.panel} open={p.open} data-room-work="">
      <summary>{workText('title', p.lang)}</summary>
      <details open={model.rooms.length === 0}>
        <summary>{workText('noDrawing', p.lang)}</summary>
        <AddRoom lang={p.lang} storeys={p.storeys ?? 5} onAdd={add} />
      </details>
      <div class={css.inputs}>
        <label>
          {workText('choose', p.lang)}
          <select value={room.id} onChange={(e) => choose(e.currentTarget.value)}>
            {rooms.map((r) => (
              <option value={r.id} key={r.id}>
                {label(r, p.lang)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>{workText(room.box ? 'hint' : 'listOnly', p.lang)}</p>
      {canRemoveRoom(model, room) && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => void change((m) => removeTypedRoom(m ?? model, room.id))}
        >
          {workText('dropRoom', p.lang)}
        </Button>
      )}
      <Editor
        key={room.id}
        {...p}
        model={model}
        places={places}
        room={room}
        others={rooms.filter((r) => r.level !== room.level && !isPlace(r.id) && !isPlace(room.id))}
      />
    </details>
  );
}
