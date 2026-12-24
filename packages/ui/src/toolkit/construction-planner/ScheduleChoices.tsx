import type { Fields } from './drawingPlacement.ts';
import { longChoice, type Row } from './drawingSchedule.ts';
import css from './placement.module.css';
import type { Form } from './useSchedule.ts';

export function AxisChoice({ row, form }: { row: Row; form: Form }) {
  const { fields, t, change } = form;
  const axis = `axis${row.mark}`,
    override = `override${row.mark}`;
  const l = Number(row.values.lengthMm),
    w = Number(row.values.widthMm);
  const short = Math.min(l, w);
  function label(side: string, n: number) {
    const length = l === w ? '' : `, ${t(n === short ? 'short' : 'long')}`;
    return `${t(side)} (${n} mm${length})`;
  }
  return (
    <div class={css.inputs}>
      <label>
        {row.mark} · {t('axis')}
        <select
          required
          value={fields[axis] ?? ''}
          onChange={(e) => change({ [axis]: e.currentTarget.value, [override]: '' })}
        >
          <option value="">—</option>
          <option value="length">{label('length', l)}</option>
          <option value="width">{label('width', w)}</option>
        </select>
      </label>
      {longChoice(row, fields) && (
        <>
          <strong role="alert">{t('directionWarning').replace('#', String(short))}</strong>
          <label class={css.confirm}>
            <input
              type="checkbox"
              required
              checked={!!fields[override]}
              onChange={(e) => change({ [override]: e.currentTarget.checked ? 'yes' : '' })}
            />
            {t('override')}
          </label>
        </>
      )}
    </div>
  );
}
export function FloorChoice({ row, form }: { row: Row; form: Form }) {
  const { fields, t, change, choice } = form;
  const plan = choice(row);
  if (!plan) return null;
  const { existing, action, duplicate, add, different } = plan;
  const old = Number(existing.count.value);
  const count = Number(row.values.count) * Number(fields[`${row.kind}Floors`] || 1);
  const key = `action${row.mark}`;
  const selected = duplicate && !fields[key] ? '' : action;
  return (
    <>
      {duplicate && <strong>{t('duplicate')}</strong>}
      {different && <strong>{t('conflict')}</strong>}
      <label>
        {existing.label} × {old}
        <select
          required
          value={selected}
          onChange={(e) => change({ [key]: e.currentTarget.value })}
        >
          {duplicate && <option value="">—</option>}
          {add && (
            <option value="add">
              {t('add')}: {old} + {count} = {old + count}
            </option>
          )}
          {!duplicate && (
            <option value="separate">
              {t('separate')} · {row.mark} ({fields.sheetNumber})
            </option>
          )}
          <option value="replace">
            {t(count === old ? 'same' : 'replaceCount').replace('#', String(count))}
          </option>
        </select>
      </label>
    </>
  );
}
export function assignChoices(form: Fields, selected: Row[], choice: Form['choice']) {
  const fields = { ...form };
  for (const row of selected) {
    const plan = choice(row);
    if (plan) {
      const key = `action${row.mark}`;
      if (plan.duplicate && fields[key] !== 'replace') throw Error();
      fields[key] = plan.action;
    }
  }
  return fields;
}
