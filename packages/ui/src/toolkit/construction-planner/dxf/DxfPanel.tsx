import type { BuildModel, ConstructionProject } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { DxfQuestions } from './DxfQuestions.tsx';
import { DxfSheet } from './DxfSheet.tsx';
import {
  accept,
  type Drawing,
  type Fields,
  floorBase,
  initial,
  type Layer,
  load,
  type Review,
  review,
  roles,
} from './data.ts';
import css from './dxf.module.css';
import { failure, label } from './strings.ts';

interface Props {
  text: string;
  sheet: string;
  lang: SiteLanguage;
  error: string;
  onAttach: () => void;
  model?: BuildModel | undefined;
  update?: (fn: (project: ConstructionProject) => ConstructionProject) => Promise<void>;
}
function useFloor({ text, sheet, lang, update, model: saved }: Props) {
  const [drawing, draw] = useState<Drawing>();
  const [layers, map] = useState<Layer[]>([]);
  const [hidden, hide] = useState<string[]>([]);
  const [fields, set] = useState<Fields>({});
  const [model, show] = useState<Review>();
  const [marks, windows] = useState<string[]>([]);
  const [busy, wait] = useState(true);
  const [message, say] = useState('');
  useEffect(() => {
    let active = true;
    if (!text) return;
    load(text)
      .then(({ drawing, suggested }) => {
        if (!active) return;
        draw(drawing);
        map(suggested);
        set(initial(drawing));
      })
      .catch((e) => {
        if (active) say(failure(e, lang));
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [text]);
  function change(v: Fields) {
    show(undefined);
    say('');
    // The floor number decides how high it stands, so its height is filled in with it.
    const base = v.level ? floorBase(saved, Number(v.level)) : null;
    set((f) => ({ ...f, confirm: '', ...(base ? { baseMm: base } : {}), ...v }));
  }
  async function act(save: boolean) {
    wait(true);
    say('');
    try {
      if (save && model && update) {
        await update((p) => ({ ...p, buildModel: accept(p.buildModel, model, sheet) }));
        say(label('saved', lang));
      } else {
        const result = await review(text, layers, fields);
        show(result);
        windows(result.parts.filter((p) => p.kind === 'window').map((p) => p.mark));
      }
    } catch (e) {
      say(failure(e, lang, save));
    } finally {
      wait(false);
    }
  }
  return { drawing, layers, map, hidden, hide, fields, change, model, marks, busy, message, act };
}
type State = ReturnType<typeof useFloor>;
function Layers({ s, lang }: { s: State; lang: SiteLanguage }) {
  const t = (k: string) => label(k, lang);
  return (
    <details>
      <summary>
        {t('layers')} ({s.layers.length})
      </summary>
      {s.layers.map(({ layer, role }, i) => (
        <div class={css.layer} key={layer}>
          <label>
            <input
              type="checkbox"
              checked={!s.hidden.includes(layer)}
              onChange={(e) =>
                s.hide(
                  e.currentTarget.checked
                    ? s.hidden.filter((l) => l !== layer)
                    : [...s.hidden, layer],
                )
              }
            />
            {t('show')} · {layer}
          </label>
          <select
            aria-label={layer}
            disabled={s.busy}
            value={role}
            onChange={(e) => {
              const next = [...s.layers];
              next[i] = { layer, role: e.currentTarget.value as Layer['role'] };
              s.map(next);
              s.change({});
            }}
          >
            {roles.map((r) => (
              <option key={r} value={r}>
                {t(r)}
              </option>
            ))}
          </select>
        </div>
      ))}
    </details>
  );
}
function Report({ model, lang }: { model: Review; lang: SiteLanguage }) {
  const t = (k: string) => label(k, lang);
  const counts = ['wall', 'door', 'window', 'slab'].map(
    (k) => `${t(`${k}s`)} ${model.parts.filter((p) => p.kind === k).length}`,
  );
  return (
    <div class={css.report}>
      <strong>
        {t('rooms')} {model.rooms.length} · {counts.join(' · ')}
      </strong>
      {!model.parts.length && <p>{t('empty')}</p>}
      <details>
        <summary>
          {t('rooms')} · {t('parts')}
        </summary>
        <ul>
          {model.rooms.map((r) => (
            <li key={r.id}>
              {r.name} · {r.box.dx} × {r.box.dy} mm
            </li>
          ))}
          {model.parts.map((p) => (
            <li key={p.id}>
              {p.mark} ·{' '}
              {p.roomIds.map((id) => model.rooms.find((r) => r.id === id)?.name).join(' / ')} ·{' '}
              {p.boxes.length}
            </li>
          ))}
        </ul>
      </details>
      <DxfQuestions review={model} lang={lang} />
    </div>
  );
}
function FieldsForm({ s, lang, d }: { s: State; lang: SiteLanguage; d: Drawing }) {
  const f = s.fields,
    t = (k: string) => label(k, lang);
  const field = (key: string, name = t(key), hint = '') => (
    <label key={key}>
      {name}
      <input
        disabled={s.busy}
        inputMode="decimal"
        placeholder={hint}
        value={f[key] ?? ''}
        onInput={(e) => s.change({ [key]: e.currentTarget.value.trim() })}
      />
    </label>
  );
  return (
    <>
      <div class={css.grid}>{['left', 'bottom', 'right', 'top'].map((k) => field(k))}</div>
      <fieldset disabled={s.busy}>
        <legend>{t('length')}</legend>
        <p>
          $INSUNITS {d.insUnits ?? '—'} ·{' '}
          {d.mmPerUnit ? `${d.mmPerUnit} ${t('declared')}` : t('unknown')}
        </p>
        {d.dimension && (
          <p>
            {t('compare')} · {d.dimension.writtenMm} / {d.dimension.scaledMm ?? '—'}{' '}
            {d.dimension.agrees === false && t('conflict')}
          </p>
        )}
        <div class={css.grid}>
          {field('drawingLength')}
          {field('actualMm')}
        </div>
      </fieldset>
      <fieldset disabled={s.busy}>
        <legend>{t('height')}</legend>
        <div class={css.grid}>
          {['level', 'baseMm', 'wallMm', 'doorMm', 'sillMm', 'headMm'].map((k) => field(k))}
        </div>
        <p>{t('slab')}</p>
        <div class={css.grid}>
          {field('overhangMm')}
          {field('thicknessMm')}
        </div>
        {s.marks.length > 0 && (
          <details>
            <summary>{t('adjust')}</summary>
            {s.marks.map((k) => (
              <div key={k} class={css.grid}>
                {field(k, `${k} ${t('sillMm')}`, f.sillMm)}
                {field(`${k}head`, `${k} ${t('headMm')}`, f.headMm)}
              </div>
            ))}
          </details>
        )}
        <label class={css.check}>
          <input
            type="checkbox"
            checked={f.confirm === 'yes'}
            onChange={(e) => s.change({ confirm: e.currentTarget.checked ? 'yes' : '' })}
          />
          {t('confirm')}
        </label>
      </fieldset>
    </>
  );
}
export function DxfPanel(props: Props) {
  const s = useFloor(props),
    { lang } = props;
  const [boxMode, setBoxMode] = useState(false);
  const t = (k: string) => label(k, lang);
  return (
    <section class={css.panel} aria-label={t('title')} aria-busy={s.busy}>
      <h3>{t('title')}</h3>
      <Button icon="file-text" onClick={props.onAttach}>
        {t('attach')}
      </Button>
      {props.error && <p role="alert">{props.error}</p>}
      {s.drawing && (
        <>
          <p>{t('intro')}</p>
          <Button
            variant={boxMode ? 'primary' : 'secondary'}
            aria-pressed={boxMode}
            onClick={() => setBoxMode(!boxMode)}
          >
            {t(boxMode ? 'boxOn' : 'box')}
          </Button>
          <DxfSheet
            boxMode={boxMode}
            onDone={() => setBoxMode(false)}
            drawing={s.drawing}
            title={t('title')}
            f={s.fields}
            hidden={s.hidden}
            change={s.busy ? () => {} : s.change}
          />
          <Layers s={s} lang={lang} />
          <FieldsForm s={s} d={s.drawing} lang={lang} />
          <Button
            variant={s.model?.parts.length ? 'secondary' : 'primary'}
            disabled={s.busy || s.fields.confirm !== 'yes'}
            onClick={() => void s.act(false)}
          >
            {t('inspect')}
          </Button>
          {s.model && <Report model={s.model} lang={lang} />}
          {props.update && s.model?.parts.length ? (
            <Button variant="primary" disabled={s.busy} onClick={() => void s.act(true)}>
              {t('save')}
            </Button>
          ) : null}
        </>
      )}
      {s.message && <p role="status">{s.message}</p>}
    </section>
  );
}
