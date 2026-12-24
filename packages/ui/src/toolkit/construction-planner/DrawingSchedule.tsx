import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { type Row, reviewRow } from './drawingSchedule.ts';
import { CONCRETE_GRADES, STEEL_GRADES } from './memberStrings.ts';
import css from './placement.module.css';
import { AxisChoice, FloorChoice } from './ScheduleChoices.tsx';
import { type Form, type Props, useSchedule } from './useSchedule.ts';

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
  const key = `row${i}`;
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
            onChange={(e) =>
              change({
                [key]: e.currentTarget.checked ? 'yes' : '',
                [`action${row.mark}`]: '',
                [`override${row.mark}`]: '',
              })
            }
          />{' '}
          {row.mark ?? '—'}
          <br />
          {t(row.kind)}
        </label>
      </th>
      <td>
        {row.cells.slice(1).map((c) => (
          <div key={c.column}>
            {t(c.column === 'main' && row.mainShort ? 'mainShort' : c.column)} ·{' '}
            <strong>{c.text ?? '—'}</strong>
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
        {(row.conflict || incompatible || (!selected && different)) && (
          <strong>{t('conflict')}</strong>
        )}
        {existing && !blocked && selected && <FloorChoice form={form} row={row} />}
        {selected && row.kind === 'slab' && <AxisChoice row={row} form={form} />}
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
                  <label>
                    {fields.sheetNumber} · {t('revision')}
                    <input
                      type="text"
                      maxLength={40}
                      value={fields.revision ?? ''}
                      onInput={(e) => change({ revision: e.currentTarget.value })}
                    />
                  </label>
                  <label class={css.confirm}>
                    <input
                      type="checkbox"
                      required
                      checked={!!fields.confirm}
                      onChange={(e) => change({ confirm: e.currentTarget.checked ? 'yes' : '' })}
                    />
                    {t('confirm')}
                  </label>
                  {form.preview && (
                    <p role="status">
                      <strong>{form.preview.summary}</strong>
                    </p>
                  )}
                  <Button type="submit" disabled={!fields.confirm || !form.preview}>
                    {t('save')} ({form.selected.length})
                  </Button>
                </>
              )}
            </>
          )}
        </fieldset>
      </form>
      {form.status && <p role={form.status === 'failed' ? 'alert' : 'status'}>{t(form.status)}</p>}
      {form.status === 'saved' && <p>{form.saved}</p>}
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
