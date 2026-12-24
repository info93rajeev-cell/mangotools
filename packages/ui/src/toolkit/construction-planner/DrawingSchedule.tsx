import type { ConstructionProject } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { type Fields, readPage } from './drawingPlacement.ts';
import { type Row, reviewRow, scheduleRevision, scheduleRows } from './drawingSchedule.ts';
import { CONCRETE_GRADES, STEEL_GRADES } from './memberStrings.ts';
import css from './placement.module.css';
import { currentRevision } from './projectModel.ts';
import { scheduleText } from './scheduleStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

interface Props {
  project: ConstructionProject;
  pdf: PDFDocumentProxy;
  page: number;
  lang: SiteLanguage;
  openTick?: number;
  onViewBbs?: () => void;
  update: (fn: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}
function useSchedule(p: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [fields, setFields] = useState<Fields>({});
  const [status, message] = useState('');
  const [busy, wait] = useState(false);
  const members = currentRevision(p.project)?.members ?? [];
  const selected = rows.filter((_, i) => fields[`row${i}`]);
  function change(patch: Fields) {
    message('');
    setFields({ ...fields, confirm: '', ...patch });
  }
  function all() {
    const patch: Fields = {};
    rows.forEach((r, i) => {
      const check = reviewRow(r, members);
      if (!check.blocked && !check.existing) patch[`row${i}`] = 'yes';
    });
    change(patch);
  }
  async function run(save: boolean) {
    wait(true);
    try {
      if (save) {
        await p.update(await scheduleRevision(p.project, selected, fields));
        setRows([]);
        message('saved');
      } else {
        const found = await scheduleRows(await readPage(p.pdf, p.page));
        setRows(found);
        message(found.length ? '' : 'empty');
      }
      setFields({});
    } catch {
      message('failed');
    } finally {
      wait(false);
    }
  }
  return {
    rows,
    fields,
    status,
    busy,
    members,
    selected,
    change,
    all,
    run,
    t: (key: string) => scheduleText(key, p.lang),
  };
}
type Form = ReturnType<typeof useSchedule>;
function Field({
  form,
  name,
  label,
  options,
}: {
  form: Form;
  name: string;
  label: string;
  options?: string[];
}) {
  const id = useId();
  const props = { id, required: true, value: form.fields[name] ?? '' };
  const edit = (value: string) => form.change({ [name]: value });
  return (
    <label for={id}>
      {label}
      {options ? (
        <select {...props} onChange={(e) => edit(e.currentTarget.value)}>
          <option value="">—</option>
          {options.map((v) => (
            <option key={v} value={v}>
              {form.t(v)}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...props}
          type="number"
          min={name.endsWith('Floors') ? 1 : 0}
          max={name.endsWith('Floors') ? 100 : 10000}
          step="1"
          onInput={(e) => edit(e.currentTarget.value)}
        />
      )}
    </label>
  );
}
function Notes({ form }: { form: Form }) {
  const kinds = [...new Set(form.selected.map((r) => r.kind))];
  const { t } = form;
  return (
    <div class={css.inputs}>
      <Field
        form={form}
        name="concreteGrade"
        label={t('concreteGrade')}
        options={CONCRETE_GRADES}
      />
      <Field form={form} name="steelGrade" label={t('steelGrade')} options={STEEL_GRADES} />
      <Field form={form} name="k" label={t('k')} options={['2', '3', '4', '6']} />
      {kinds.some((k) => k === 'column' || k === 'beam') && (
        <Field form={form} name="angle" label={t('angle')} options={['90', '135', '180']} />
      )}
      {kinds.includes('beam') && (
        <Field form={form} name="ends" label={t('ends')} options={['straight']} />
      )}
      {kinds.map((k) => (
        <Field key={k} form={form} name={k} label={`${t(k)} · ${t('cover')}`} />
      ))}
      {kinds
        .filter((k) => k !== 'footing')
        .map((k) => (
          <Field
            key={`${k}Floors`}
            form={form}
            name={`${k}Floors`}
            label={`${t(k)} · ${t('copies')}`}
          />
        ))}
    </div>
  );
}
function Review({ form, row, i }: { form: Form; row: Row; i: number }) {
  const { t, fields, change } = form;
  const { blocked, existing, different, incompatible } = reviewRow(row, form.members);
  const key = `row${i}`,
    replace = `replace${row.mark}`;
  const selected = !!fields[key];
  const copies = row.kind === 'footing' ? 1 : fields[`${row.kind}Floors`];
  return (
    <tr>
      <th scope="row">
        <label>
          <input
            type="checkbox"
            checked={selected}
            disabled={blocked}
            onChange={(e) => change({ [key]: e.currentTarget.checked ? 'yes' : '', [replace]: '' })}
          />{' '}
          {row.mark ?? '—'}
          <br />
          {t(row.kind)}
        </label>
      </th>
      <td>
        {row.cells.slice(1).map((c) => (
          <div key={c.column}>
            {t(c.column)} · <strong>{c.text ?? '—'}</strong>
          </div>
        ))}
        {row.scope !== 'printed' && t(row.scope)}
        {selected && copies && (
          <div>
            {t('total')} · {Number(copies) * Number(row.values.count)}
          </div>
        )}
      </td>
      <td>
        {row.cells
          .filter((c) => c.missing)
          .map((c) => (
            <div key={c.column}>
              {t(c.column)} · {t(c.missing ?? '')}
            </div>
          ))}
        {(different || row.conflict || incompatible) && <strong>{t('conflict')}</strong>}
        {existing && !blocked && (
          <label class={css.confirm}>
            <input
              type="checkbox"
              disabled={!selected}
              required={selected}
              checked={fields[replace] === existing.id}
              onChange={(e) => change({ [replace]: e.currentTarget.checked ? existing.id : '' })}
            />
            {t('replace')} ({existing.label} × {existing.count.value})
          </label>
        )}
        {selected && row.kind === 'slab' && (
          <div class={css.inputs}>
            <Field
              form={form}
              name={`axis${row.mark}`}
              label={`${row.mark} · ${t('axis')}`}
              options={['length', 'width']}
            />
          </div>
        )}
      </td>
    </tr>
  );
}
export function DrawingSchedule(p: Props) {
  const form = useSchedule(p);
  const { rows, t, fields, change, run, busy } = form;
  const [open, setOpen] = useState(Boolean(p.openTick));
  const summaryRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!p.openTick) return;
    setOpen(true);
    requestAnimationFrame(() => {
      detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      summaryRef.current?.focus();
    });
  }, [p.openTick]);
  return (
    <details
      ref={detailsRef}
      class={css.panel}
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary ref={summaryRef} tabIndex={-1}>
        {t('start')}
      </summary>
      <p>{t('help')}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(true);
        }}
      >
        <fieldset disabled={busy}>
          <Button type="button" onClick={() => void run(false)}>
            {t('read')}
          </Button>
          {!!rows.length && (
            <>
              <Button type="button" onClick={form.all}>
                {t('select')}
              </Button>
              <div class={css.tableWrap}>
                <table>
                  <thead>
                    <tr>
                      {['mark', 'printed', 'missing'].map((k) => (
                        <th key={k}>{t(k)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <Review key={i} form={form} row={row} i={i} />
                    ))}
                  </tbody>
                </table>
              </div>
              {!!form.selected.length && (
                <>
                  <Notes form={form} />
                  <label class={css.confirm}>
                    <input
                      type="checkbox"
                      required
                      checked={!!fields.confirm}
                      onChange={(e) => change({ confirm: e.currentTarget.checked ? 'yes' : '' })}
                    />
                    {t('confirm')}
                  </label>
                  <Button type="submit" disabled={!fields.confirm}>
                    {t('save')} ({form.selected.length})
                  </Button>
                </>
              )}
            </>
          )}
        </fieldset>
      </form>
      {form.status && <p role={form.status === 'failed' ? 'alert' : 'status'}>{t(form.status)}</p>}
      {form.status === 'saved' && p.onViewBbs && (
        <div>
          <Button variant="primary" onClick={p.onViewBbs}>
            {t('viewBbs')}
          </Button>
        </div>
      )}
    </details>
  );
}
