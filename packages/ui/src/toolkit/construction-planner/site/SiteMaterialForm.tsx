import type { MaterialMovement, SiteStage } from '@mangotools/runtime';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { materialName, storedMaterial, storedUnit, unitName } from './materialNames.ts';
import {
  MATERIAL_PRESETS,
  type MaterialDraft,
  validateMaterialDraft,
} from './materialsMoneyActions.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { PaidChoice } from './PaidChoice.tsx';
import { ReceiptFields, useReceipt } from './ReceiptFields.tsx';
import type { SiteLedgerStockItem } from './siteEngineSchemas.ts';
import { localTodayIso } from './siteFormat.ts';
import {
  MATERIAL_PRESET_LABELS,
  MOVEMENT_KIND_LABELS,
  siteMaterialsStrings as ms,
} from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { floorLabel, stageTemplateById } from './stageStrings.ts';

function stageOptionLabel(stage: SiteStage, lang: SiteLanguage): string {
  const base = stage.customName ?? stageTemplateById(stage.templateId)?.[lang] ?? stage.templateId;
  const fl = floorLabel(stage.floor, lang);
  return fl ? `${base} (${fl})` : base;
}

const KINDS: readonly MaterialMovement['kind'][] = ['received', 'used', 'returned', 'wasted'];

function ChipRow<T extends string>(props: {
  label: string;
  items: readonly { id: T; label: string }[];
  active: string;
  onPick: (id: T) => void;
}) {
  return (
    <fieldset class={`${css.fieldsetReset} ${page.wide}`}>
      <legend class={css.stageMetaLabel}>{props.label}</legend>
      <div class={page.chips}>
        {props.items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={props.active === item.id}
            onClick={() => props.onPick(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

interface FieldsProps {
  draft: MaterialDraft;
  lang: SiteLanguage;
  onPatch: (next: Partial<MaterialDraft>) => void;
}

function MainFields({ draft, lang, onPatch }: FieldsProps) {
  return (
    <>
      <Field id="cp-mat-name" label={ms.materialNameLabel[lang]}>
        <TextInput
          id="cp-mat-name"
          value={materialName(draft.material, lang)}
          onValue={(v) => onPatch({ material: storedMaterial(v) })}
        />
      </Field>
      <Field id="cp-mat-unit" label={ms.materialUnitLabel[lang]}>
        <TextInput
          id="cp-mat-unit"
          value={unitName(draft.unit, lang)}
          onValue={(v) => onPatch({ unit: storedUnit(v) })}
        />
      </Field>
      <Field id="cp-mat-qty" label={ms.quantityLabel[lang]}>
        <NumberField
          id="cp-mat-qty"
          value={draft.quantity}
          placeholder="50"
          onValue={(v) => onPatch({ quantity: v })}
        />
      </Field>
      <Field id="cp-mat-date" label={ms.dateLabel[lang]}>
        <input
          id="cp-mat-date"
          type="date"
          max={localTodayIso()}
          class={css.dateInput}
          value={draft.date}
          onInput={(e) => {
            if (e.currentTarget.value) onPatch({ date: e.currentTarget.value });
          }}
        />
      </Field>
      {draft.kind === 'received' && (
        <>
          <Field id="cp-mat-amount" label={ms.billAmountLabel[lang]}>
            <NumberField
              id="cp-mat-amount"
              prefix="₹"
              value={draft.amount}
              placeholder="20400.50"
              onValue={(v) => onPatch({ amount: v })}
            />
          </Field>
          {draft.amount.trim() !== '' && (
            <PaidChoice
              id="cp-mat-paid"
              mode={draft.paidMode ?? 'full'}
              amount={draft.paidAmount}
              lang={lang}
              onPatch={onPatch}
            />
          )}
        </>
      )}
    </>
  );
}

function OptionalFields({
  draft,
  lang,
  onPatch,
  stages,
  children,
}: FieldsProps & { stages: SiteStage[]; children: ComponentChildren }) {
  const stageOptions = [
    { value: '', label: ms.noStageOption[lang] },
    ...stages.map((st) => ({ value: st.id, label: stageOptionLabel(st, lang) })),
  ];
  return (
    <details class={`${page.more} ${page.wide}`}>
      <summary>{pg.moreOptional[lang]}</summary>
      <div class={page.moreBody}>
        {draft.kind === 'received' && (
          <Field id="cp-mat-supplier" label={ms.supplierLabel[lang]}>
            <TextInput
              id="cp-mat-supplier"
              value={draft.supplier}
              onValue={(v) => onPatch({ supplier: v })}
            />
          </Field>
        )}
        <Field id="cp-mat-stage" label={ms.stageLinkLabel[lang]}>
          <Select
            id="cp-mat-stage"
            value={draft.stageId}
            options={stageOptions}
            onValue={(v) => onPatch({ stageId: v })}
          />
        </Field>
        <Field id="cp-mat-note" label={ms.noteLabel[lang]}>
          <TextInput id="cp-mat-note" value={draft.note} onValue={(v) => onPatch({ note: v })} />
        </Field>
        {children}
      </div>
    </details>
  );
}

interface FormProps {
  initialKind: MaterialMovement['kind'];
  stages: SiteStage[];
  todayIso: string;
  lang: SiteLanguage;
  busy: boolean;
  onClose?: () => void;
  onSave: (entry: MaterialMovement) => Promise<void>;
  /** What is in hand now, to ask before the stock goes below zero. */
  stock: SiteLedgerStockItem[];
}

export function SiteMaterialForm(props: FormProps) {
  const { stages, lang, busy, onClose } = props;
  const { draft, patch, receipt, handleSubmit, error } = useMaterialDraft(props);
  return (
    <form class={`${page.card} ${page.form}`} onSubmit={handleSubmit}>
      <h3 class={page.wide}>{ms.addMaterialHeading[lang]}</h3>
      <ChipRow
        label={ms.kindLabel[lang]}
        items={KINDS.map((id) => ({ id, label: MOVEMENT_KIND_LABELS[id][lang] }))}
        active={draft.kind}
        onPick={(kind) => patch({ kind })}
      />
      <ChipRow
        label={pg.colMaterial[lang]}
        items={MATERIAL_PRESETS.map(({ id }) => ({ id, label: MATERIAL_PRESET_LABELS[id][lang] }))}
        active={draft.material.toLowerCase()}
        onPick={(id) =>
          patch({ material: id, unit: MATERIAL_PRESETS.find((p) => p.id === id)?.unit ?? '' })
        }
      />
      <MainFields draft={draft} lang={lang} onPatch={patch} />
      <OptionalFields draft={draft} lang={lang} onPatch={patch} stages={stages}>
        {draft.kind === 'received' && (
          <ReceiptFields form={receipt} lang={lang} busy={busy} material={draft.material} />
        )}
      </OptionalFields>
      {error && (
        <div class={page.wide}>
          <InlineAlert tone="danger" role="alert">
            <p>{error}</p>
          </InlineAlert>
        </div>
      )}
      <div class={`${page.actions} ${page.wide}`}>
        <Button type="submit" variant="primary" disabled={busy || receipt.busy}>
          {ms.saveMaterialBtn[lang]}
        </Button>
        {onClose && (
          <Button variant="ghost" onClick={onClose}>
            {pg.close[lang]}
          </Button>
        )}
      </div>
    </form>
  );
}

/** Null when there is enough. Otherwise the quantity the records say is in hand. */
function shortStock(entry: MaterialMovement, stock: SiteLedgerStockItem[]): string | null {
  if (entry.kind === 'received') return null;
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const held = stock.find((s) => same(s.material, entry.material) && same(s.unit, entry.unit));
  const inHand = held?.inHand ?? '0';
  return Number(entry.quantity) > Number(inHand) ? inHand : null;
}

function useMaterialDraft({ todayIso, lang, busy, onSave, initialKind, stock }: FormProps) {
  const [draft, setDraft] = useState<MaterialDraft>(() => ({
    date: todayIso,
    kind: initialKind,
    material: 'cement',
    unit: 'bag',
    quantity: '',
    amount: '',
    paidAmount: '',
    paidMode: 'full',
    supplier: '',
    stageId: '',
    note: '',
  }));
  const [error, setError] = useState('');
  const [asked, setAsked] = useState('');

  const patch = (next: Partial<MaterialDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    if (error) setError('');
  };

  const receipt = useReceipt(lang, onSave);
  const handleSubmit = async (event: Event) => {
    event.preventDefault();
    const res = validateMaterialDraft(draft, lang);
    if (res.error || !res.entry) return setError(res.error ?? ms.qtyError[lang]);
    const askKey = `${res.entry.kind} ${res.entry.material} ${res.entry.quantity}`;
    const short = shortStock(res.entry, stock);
    if (short !== null && asked !== askKey) {
      setAsked(askKey);
      return setError(`${pg.overUse[lang]} ${short} ${unitName(res.entry.unit, lang)}`);
    }
    setError('');
    if (receipt.busy || busy) return;
    const failure = await receipt.submit(res.entry);
    if (failure) return setError(failure);
    setDraft((prev) => ({
      ...prev,
      quantity: '',
      amount: '',
      paidAmount: '',
      supplier: '',
      note: '',
    }));
  };

  return { draft, patch, receipt, handleSubmit, error };
}
