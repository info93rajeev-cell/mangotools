import type { SiteStage, StageTestRecord } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Field } from '../../../primitives/Field.tsx';
import { NumberField, TextInput } from '../../../primitives/inputs.tsx';
import { MIN_INSULATION } from '../model/partTests.ts';
import { plainNumber } from './moneyInput.ts';
import page from './ownerPage.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import type { SiteRole } from './stageCatalogEngineer.ts';
import { tradeStageStrings as tt } from './tradeStageStrings.ts';

type Key = keyof StageTestRecord;
type Reading = Exclude<Key, 'tester' | 'licence'>;

/** Readings asked for on each stage that ends with a test. */
const READINGS: Readonly<Record<string, readonly Reading[]>> = {
  services: ['pressure', 'minutes'],
  wiring: ['insulation'],
  fittings: ['insulation', 'earthOhm', 'rccbMs'],
};
const isReading = (typed: string) => /^\d{1,12}(\.\d{1,4})?$/.test(plainNumber(typed));

export function hasTestRecord(stage: Pick<SiteStage, 'templateId'>): boolean {
  return stage.templateId in READINGS;
}

function withValue(stage: SiteStage, key: Key, value: string): SiteStage {
  const { testRecord, ...rest } = stage;
  const { [key]: _, ...others } = testRecord ?? {};
  const record = value ? { ...others, [key]: value } : others;
  return Object.keys(record).length ? { ...rest, testRecord: record } : rest;
}

interface Props {
  stage: SiteStage;
  lang: SiteLanguage;
  role: SiteRole | undefined;
  onPatchStage: (updater: (prev: SiteStage) => SiteStage) => void;
}

function RecordField({ stage, lang, onPatchStage, name }: Props & { name: Key }) {
  const [typed, setTyped] = useState(stage.testRecord?.[name] ?? '');
  const words = name === 'tester' || name === 'licence';
  const bad = !words && typed.trim() !== '' && !isReading(typed);
  const id = `test-${name}-${stage.id}`;
  const change = (value: string) => {
    setTyped(value);
    const clean = words ? value.trim().slice(0, 160) : plainNumber(value);
    // A half-typed number is not a reading, so nothing wrong is ever stored.
    onPatchStage((prev) => withValue(prev, name, words || isReading(value) ? clean : ''));
  };
  return (
    <Field id={id} label={tt[name][lang]}>
      {words ? (
        <TextInput id={id} value={typed} maxLength={160} onValue={change} />
      ) : (
        <NumberField id={id} value={typed} invalid={bad} onValue={change} />
      )}
    </Field>
  );
}

/** Tester for everyone, meter readings for the engineer. Shown on the stage and in the print. */
export function StageTestRecordBlock(props: Props) {
  const { stage, lang, role } = props;
  const readings = READINGS[stage.templateId];
  if (!readings) return null;
  // Once the stage is signed the readings stay as they were. Reopening it is seen by everybody.
  if (stage.status === 'done') {
    const text = testRecordText(stage, lang);
    return text ? (
      <p class={page.muted} data-test-record="signed">
        {tt.recordHeading[lang]}: {text}
      </p>
    ) : null;
  }
  const low = Number(stage.testRecord?.insulation ?? MIN_INSULATION) < MIN_INSULATION;
  // An owner still sees readings an engineer wrote.
  const keys = readings.filter((key) => role === 'engineer' || stage.testRecord?.[key]);
  return (
    <section class={page.stack} data-test-record="">
      <strong>{tt.recordHeading[lang]}</strong>
      <div class={page.form}>
        <RecordField {...props} name="tester" />
        <RecordField {...props} name="licence" />
        {keys.map((key) => (
          <RecordField key={key} {...props} name={key} />
        ))}
      </div>
      {low && <p role="alert">{tt.insulationLow[lang]}</p>}
      {keys.includes('pressure') && <p class={page.muted}>{tt.pressureNote[lang]}</p>}
      {keys.includes('earthOhm') && <p class={page.muted}>{tt.earthNote[lang]}</p>}
    </section>
  );
}

/** One line for the print: who tested and what was read. */
export function testRecordText(stage: SiteStage, lang: SiteLanguage): string {
  const record = stage.testRecord;
  if (!record) return '';
  const keys: Key[] = [
    'tester',
    'licence',
    'pressure',
    'minutes',
    'insulation',
    'earthOhm',
    'rccbMs',
  ];
  return keys
    .flatMap((key) => (record[key] ? [`${tt[key][lang]}: ${record[key]}`] : []))
    .join(' · ');
}
