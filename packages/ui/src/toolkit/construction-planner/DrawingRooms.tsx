import type { ConstructionProject } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { type Fields, readPage } from './drawingPlacement.ts';
import {
  confirmedModel,
  type Plan,
  readRooms,
  roomHeights,
  roomId,
  saveRooms,
} from './drawingRooms.ts';
import { RoomWork } from './model/RoomWork.tsx';
import css from './placement.module.css';

import { roomText } from './roomStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import { floorLabel } from './site/stageStrings.ts';

interface Props {
  project: ConstructionProject;
  pdf: PDFDocumentProxy;
  page: number;
  lang: SiteLanguage;
  update: (fn: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}
function retained(fields: Fields, plan: Plan | undefined, selected: Set<string>) {
  const next = { ...fields };
  for (const o of plan?.openings ?? []) {
    const wall = plan?.walls.find((w) => w.id === fields[o.id]);
    if (!wall?.rooms.some((id) => selected.has(id))) delete next[o.id];
  }
  return next;
}
function useRoomForm(p: Props) {
  const [level, choose] = useState(0);
  const [fields, set] = useState<Fields>(() => roomHeights(p.project, 0));

  const [plan, show] = useState<Plan>();
  const [selected, check] = useState(new Set<string>());
  const [busy, wait] = useState(false);
  const [status, message] = useState('');
  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    check(next);
    set(retained(fields, plan, next));
    message('');
  }
  function floor(n: number) {
    choose(n);
    set(roomHeights(p.project, n));
    preview(undefined);
    message('');
  }
  function edit(k: string, v: string) {
    set({ ...fields, [k]: v });
    message('');
    if (['base', 'height', 'thickness'].includes(k)) {
      preview(undefined);
    }
  }
  function preview(found?: Plan) {
    if (found?.writtenThickness && !fields.thickness)
      set({ ...fields, thickness: found.writtenThickness });
    show(found);
    check(new Set());
  }
  async function run(save = false) {
    wait(true);
    message('');
    try {
      const source = await readPage(p.pdf, p.page);
      const found = await readRooms(source, fields, save ? plan : undefined);
      if (!found.rooms.length) return message('empty');
      if (found.issues.length) return message('failed');
      if (!save) {
        preview(found);
        return;
      }
      const model = confirmedModel(p.project, found, level, selected, fields);
      await p.update((curr) => saveRooms(curr, p.project, model));
      show(undefined);
      check(new Set());
      set({ base: fields.base, height: fields.height, thickness: fields.thickness });
      message('saved');
    } catch {
      message('failed');
    } finally {
      wait(false);
    }
  }
  return {
    level,
    fields,
    selected,
    plan,
    status,
    busy,
    edit,
    run,
    floor,
    toggle,
    t: (key: string) => roomText(key, p.lang),
  };
}
type Form = ReturnType<typeof useRoomForm>;
function NumberField({ form, name, id = '' }: { form: Form; name: string; id?: string }) {
  const key = id + name;
  return (
    <label>
      {id} {form.t(name)}
      <input
        type="number"
        required
        min={name === 'base' || id ? 0 : 1}
        max="999999"
        step="1"
        value={form.fields[key] ?? ''}
        onInput={(e) => form.edit(key, e.currentTarget.value)}
      />
    </label>
  );
}
function Openings({ form, plan }: { form: Form; plan: Plan }) {
  const { t, fields, selected, edit } = form;
  const walls = plan.walls.filter((w) => w.rooms.some((r) => selected.has(r)));
  if (!plan.openings.length) return null;
  return (
    <section>
      <h4>{t('openings')}</h4>
      <p>{t('note')}</p>
      {plan.openings.map((o) => (
        <div key={o.id} class={css.inputs}>
          <label>
            {o.id} · {o.size} · {t('wall')}
            <select value={fields[o.id] ?? ''} onChange={(e) => edit(o.id, e.currentTarget.value)}>
              <option value="">{t('skip')}</option>
              {walls.map((w) => (
                <option key={w.id} value={w.id}>
                  {wallName(plan, w.id)}
                </option>
              ))}
            </select>
          </label>
          {fields[o.id] && (
            <>
              <NumberField form={form} name="offset" id={o.id} />
              <NumberField form={form} name="sill" id={o.id} />
            </>
          )}
        </div>
      ))}
    </section>
  );
}
function wallName(plan: Plan, id: string) {
  const [axis, start, at, length] = id.split(':');
  const rooms = plan.rooms.filter((r) => plan.walls.find((w) => w.id === id)?.rooms.includes(r.id));
  return `${rooms.map((r) => r.name).join(' / ')} · ${axis.toUpperCase()} ${start} → ${Number(start) + Number(length)} · ${axis === 'x' ? 'Y' : 'X'}=${at}`;
}
function Review({ form, plan, project }: { form: Form; plan: Plan; project: ConstructionProject }) {
  const { t, selected, level, toggle } = form;
  const other =
    project.buildModel?.parts.filter(
      (p) => p.level === level && p.confirmed && !p.boxes.length && !p.roomIds.length,
    ) ?? [];
  return (
    <>
      {plan.rooms.map((r) => (
        <label key={r.id} class={css.confirm}>
          <input
            type="checkbox"
            checked={selected.has(r.id)}
            disabled={!r.box || !!r.issue}
            onChange={() => toggle(r.id)}
          />
          {r.name} · {r.size} · {t('bay')} ({r.x}, {r.y}) {r.issue && t(r.issue)}
          {project.buildModel?.rooms.some((item) => item.id === roomId(level, r)) &&
            t('savedBefore')}
        </label>
      ))}
      {!!selected.size && (
        <>
          <Openings form={form} plan={plan} />
          {!!other.length && (
            <details>
              <summary>{t('parts')}</summary>
              <div class={css.inputs}>
                {other.map((p) => (
                  <label key={p.id}>
                    {p.mark} · {t('room')}
                    <select
                      value={form.fields[p.id] ?? ''}
                      onChange={(e) => form.edit(p.id, e.currentTarget.value)}
                    >
                      <option value="">{t('skip')}</option>
                      {plan.rooms
                        .filter((r) => selected.has(r.id))
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                    </select>
                  </label>
                ))}
              </div>
            </details>
          )}
          <p>
            {t('summary')} · {selected.size} /{' '}
            {plan.walls.filter((w) => w.rooms.some((id) => selected.has(id))).length} /{' '}
            {plan.openings.filter((o) => form.fields[o.id]).length}
          </p>
          <Button type="submit">{t('save')}</Button>
        </>
      )}
    </>
  );
}
export function DrawingRooms(p: Props) {
  const form = useRoomForm(p);
  const { t, plan, status, level, busy, run } = form;
  return (
    <>
      <details class={css.panel}>
        <summary>{t('title')}</summary>
        <p>{t('help')}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(!!plan && !!form.selected.size);
          }}
        >
          <fieldset disabled={busy}>
            <div class={css.inputs}>
              <label>
                {t('level')}
                <select value={level} onChange={(e) => form.floor(Number(e.currentTarget.value))}>
                  {Array.from({ length: p.project.site?.plan?.storeys ?? 5 }, (_, n) => (
                    <option key={n} value={n}>
                      {floorLabel(n, p.lang)}
                    </option>
                  ))}
                </select>
              </label>
              {['base', 'height', 'thickness'].map((k) => (
                <NumberField form={form} name={k} key={k} />
              ))}
            </div>
            <Button type="button" onClick={() => void run()}>
              {t(form.fields.thickness ? 'review' : 'read')}
            </Button>
            {plan && <Review form={form} plan={plan} project={p.project} />}
          </fieldset>
        </form>
        {status && <p role={status === 'failed' ? 'alert' : 'status'}>{t(status)}</p>}
      </details>
      <RoomWork
        model={p.project.buildModel}
        update={p.update}
        storeys={p.project.site?.plan?.storeys}
        lang={p.lang}
      />
    </>
  );
}
