import type { BuildModel, BuildRoom, ConstructionProject } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import css from '../placement.module.css';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { floorLabel } from '../site/stageStrings.ts';
import { MODEL_KIND_LABELS, modelText } from './modelStrings.ts';
import {
  applyRoomChanges,
  type Choices,
  factKeys,
  type Kind,
  roomChanges,
  roomChoices,
  types,
} from './roomWork.ts';
import { workText } from './roomWorkStrings.ts';

interface Props {
  lang: SiteLanguage;
  model: BuildModel;
  update: (fn: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}
const label = (room: BuildRoom, lang: SiteLanguage) =>
  `${floorLabel(room.level, lang)} · ${room.name}`;
function useChoices(p: Props, room: BuildRoom) {
  const [choices, set] = useState<Choices>(() => roomChoices(p.model, room.id));
  const [copies, repeat] = useState<string[]>([]);
  const [pending, ask] = useState<Awaited<ReturnType<typeof roomChanges>>>();
  const [status, message] = useState('');
  const [busy, wait] = useState(false);
  function edit(kind: Kind, data?: Record<string, string>) {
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
      const change = pending ?? (await roomChanges(p.model, [room.id, ...copies], choices));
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
type Form = ReturnType<typeof useChoices>;
function Task({ form, kind, lang }: { form: Form; kind: Kind; lang: SiteLanguage }) {
  const data = form.choices[kind],
    title = modelText(MODEL_KIND_LABELS[kind], lang);
  return (
    <div>
      <label class={css.confirm}>
        <input
          type="checkbox"
          checked={!!data}
          onChange={(e) => form.edit(kind, e.currentTarget.checked ? {} : undefined)}
        />
        {title}
      </label>
      {data && kind !== 'floor' && (
        <details>
          <summary>
            {form.t('optional')} · {title}
          </summary>
          <div class={css.inputs}>
            {factKeys(kind).map((k) => (
              <label key={k}>
                {form.t(k)}
                <input
                  type="text"
                  maxLength={100}
                  value={data[k] ?? ''}
                  onInput={(e) => form.edit(kind, { ...data, [k]: e.currentTarget.value })}
                />
              </label>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
function Editor(p: Props & { room: BuildRoom; others: BuildRoom[] }) {
  const form = useChoices(p, p.room);
  const { t, pending, status, busy } = form;
  return (
    <>
      <fieldset disabled={busy || !!pending}>
        {types.map((kind) => (
          <Task key={kind} kind={kind} lang={p.lang} form={form} />
        ))}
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
                {part.mark} · {t('steps')} {part.log.length}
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
export function RoomWork(p: Props) {
  const [id, choose] = useState('');
  const rooms = p.model.rooms.filter((r) => r.box && r.level >= 0);
  if (!rooms.length) return null;
  const room = rooms.find((r) => r.id === id) ?? rooms[0];
  return (
    <details class={css.panel}>
      <summary>{workText('title', p.lang)}</summary>
      <p>{workText('hint', p.lang)}</p>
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
      <Editor
        key={room.id}
        {...p}
        room={room}
        others={rooms.filter((r) => r.level !== room.level)}
      />
    </details>
  );
}
