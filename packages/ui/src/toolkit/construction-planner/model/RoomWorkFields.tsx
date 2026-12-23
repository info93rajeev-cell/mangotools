import type { BuildRoom } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import css from '../placement.module.css';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { MODEL_KIND_LABELS, modelText } from './modelStrings.ts';
import type { ChoiceKey, Choices, Kind } from './roomWork.ts';
import {
  CIRCUITS,
  factKeys,
  factOptions,
  firstFacts,
  kindOf,
  nextKey,
  roomWarnings,
} from './roomWorkRules.ts';
import { QUICK_NAMES, workText } from './roomWorkStrings.ts';

/** The part of the room form these fields need. */
export interface RoomForm {
  choices: Choices;
  edit: (key: ChoiceKey, data?: Record<string, string>) => void;
}

interface FieldProps {
  kind: Kind;
  name: string;
  value: string;
  lang: SiteLanguage;
  onValue: (value: string) => void;
}

/** A list of usual sizes, with a box for anything else. */
function PickField({ options, ...p }: FieldProps & { options: readonly string[] }) {
  const known = !p.value || options.includes(p.value);
  const [typing, setTyping] = useState(!known);
  const label = workText(p.name, p.lang);
  return (
    <label>
      {label}
      <select
        value={typing ? 'other' : p.value}
        onChange={(e) => {
          const picked = e.currentTarget.value;
          setTyping(picked === 'other');
          p.onValue(picked === 'other' ? '' : picked);
        }}
      >
        <option value="">{workText('notWritten', p.lang)}</option>
        {options.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
        <option value="other">{workText('other', p.lang)}</option>
      </select>
      {typing && (
        <input
          type="text"
          maxLength={100}
          aria-label={`${label}: ${workText('other', p.lang)}`}
          value={p.value}
          onInput={(e) => p.onValue(e.currentTarget.value)}
        />
      )}
    </label>
  );
}

function FactField(p: FieldProps) {
  const options = factOptions(p.kind, p.name);
  if (options) return <PickField {...p} options={options} />;
  const slope = p.name === 'slope';
  return (
    <label>
      {workText(p.name, p.lang)}
      <input
        type="text"
        inputMode={['slope', 'litres', 'ways'].includes(p.name) ? 'decimal' : 'text'}
        maxLength={100}
        value={slope ? p.value.replace(/^1\s*:\s*/, '') : p.value}
        onInput={(e) => {
          const typed = e.currentTarget.value;
          p.onValue(slope && /^\d+(\.\d*)?$/.test(typed) ? `1:${typed}` : typed);
        }}
      />
    </label>
  );
}

function Task(props: {
  form: RoomForm;
  id: ChoiceKey;
  room: BuildRoom;
  hasVent: boolean;
  lang: SiteLanguage;
}) {
  const { form, id, room, lang } = props;
  const kind = kindOf(id);
  const data = form.choices[id];
  const plain = modelText(MODEL_KIND_LABELS[kind], lang);
  const title = data?.name ? `${data.name} (${plain})` : plain;
  const keys = data ? factKeys(kind, data) : [];
  return (
    <div>
      <label class={css.confirm}>
        <input
          type="checkbox"
          checked={!!data}
          onChange={(e) => form.edit(id, e.currentTarget.checked ? firstFacts(kind) : undefined)}
        />
        {title}
        {id !== kind && !data?.name ? ` ${id.split(':')[1]}` : ''}
      </label>
      {data && keys.length > 0 && (
        <details open={id !== kind || !!data.name || undefined}>
          <summary>
            {workText('optional', lang)} · {title}
          </summary>
          <div class={css.inputs}>
            {keys.map((name) => (
              <FactField
                key={name}
                kind={kind}
                name={name}
                lang={lang}
                value={data[name] ?? ''}
                onValue={(value) => form.edit(id, { ...data, [name]: value })}
              />
            ))}
          </div>
        </details>
      )}
      {data &&
        roomWarnings(kind, data, room, props.hasVent).map((code) => (
          <p key={code} class={css.warn} data-room-warning={code}>
            ⚠ {workText(code, lang)}
          </p>
        ))}
    </div>
  );
}

/** A second circuit of the same kind, or one of the heavy loads that need their own. */
function MoreCircuits({ form, kind, lang }: { form: RoomForm; kind: Kind; lang: SiteLanguage }) {
  const add = (name?: string) => {
    const id = nextKey(form.choices, kind);
    if (id) form.edit(id, name ? { name } : {});
  };
  return (
    <div class={css.chips}>
      {kind === 'power-circuit' && <span>{workText('separate', lang)}:</span>}
      {kind === 'power-circuit' &&
        QUICK_NAMES.map(([en, hi]) => (
          <Button
            key={en}
            size="sm"
            variant="secondary"
            onClick={() => add(lang === 'hi' ? hi : en)}
          >
            + {lang === 'hi' ? hi : en}
          </Button>
        ))}
      {form.choices[kind] && (
        <Button size="sm" variant="secondary" onClick={() => add()}>
          + {workText('another', lang)}: {modelText(MODEL_KIND_LABELS[kind], lang)}
        </Button>
      )}
    </div>
  );
}

const ELECTRIC: readonly Kind[] = [...CIRCUITS, 'distribution-board', 'earthing'];

/** Every kind of work for this room, under its trade. */
export function RoomTasks(props: {
  form: RoomForm;
  kinds: readonly Kind[];
  room: BuildRoom;
  hasVent: boolean;
  lang: SiteLanguage;
}) {
  const { form, lang } = props;
  const chosen = (Object.keys(form.choices) as ChoiceKey[]).filter((id) => form.choices[id]);
  // Work saved earlier stays visible even if this place no longer offers it.
  const kinds = [...new Set([...props.kinds, ...chosen.map(kindOf)])];
  const group = (heading: string, list: Kind[]) =>
    list.length > 0 && (
      <div>
        {heading && <strong>{workText(heading, lang)}</strong>}
        {list.map((kind) => (
          <div key={kind}>
            <Task {...props} id={kind} />
            {chosen
              .filter((id) => id !== kind && kindOf(id) === kind)
              .map((id) => (
                <Task key={id} {...props} id={id} />
              ))}
            {CIRCUITS.includes(kind) && <MoreCircuits form={form} kind={kind} lang={lang} />}
          </div>
        ))}
      </div>
    );
  return (
    <>
      {group(
        '',
        kinds.filter((kind) => kind === 'floor'),
      )}
      {group(
        'electric',
        kinds.filter((kind) => ELECTRIC.includes(kind)),
      )}
      {group(
        'water',
        kinds.filter((kind) => kind !== 'floor' && !ELECTRIC.includes(kind)),
      )}
    </>
  );
}
