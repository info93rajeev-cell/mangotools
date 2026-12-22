import type { MaterialMovement, SiteStage } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import {
  MATERIAL_PRESETS,
  type MaterialDraft,
  validateMaterialDraft,
} from './materialsMoneyActions.ts';
import { ReceiptFields, useReceipt } from './ReceiptFields.tsx';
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

function KindAndPresetRow({
  kind,
  material,
  lang,
  onKind,
  onPickPreset,
}: {
  kind: MaterialMovement['kind'];
  material: string;
  lang: SiteLanguage;
  onKind: (k: MaterialMovement['kind']) => void;
  onPickPreset: (id: string, unit: string) => void;
}) {
  return (
    <>
      <div>
        <span class={css.stageMetaLabel}>{ms.kindLabel[lang]}</span>
        <div class={css.progressButtons}>
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              class={css.unitBtn}
              aria-pressed={kind === k}
              onClick={() => onKind(k)}
            >
              {MOVEMENT_KIND_LABELS[k][lang]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span class={css.stageMetaLabel}>{ms.presetLabel[lang]}</span>
        <div class={css.progressButtons}>
          {MATERIAL_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              class={css.unitBtn}
              aria-pressed={material.toLowerCase() === p.id}
              onClick={() => onPickPreset(p.id, p.unit)}
            >
              {MATERIAL_PRESET_LABELS[p.id][lang]}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function ReceivedPaymentFields({
  amount,
  paidAmount,
  supplier,
  lang,
  onChange,
}: {
  amount: string;
  paidAmount: string;
  supplier: string;
  lang: SiteLanguage;
  onChange: (patch: Partial<MaterialDraft>) => void;
}) {
  return (
    <>
      <div class={css.stageInputsGrid}>
        <Field id="cp-mat-amount" label={ms.billAmountLabel[lang]}>
          <NumberField
            id="cp-mat-amount"
            prefix="₹"
            value={amount}
            placeholder="20400.50"
            onValue={(v) => onChange({ amount: v })}
          />
        </Field>
        <Field id="cp-mat-paid" label={ms.paidAmountLabel[lang]}>
          <NumberField
            id="cp-mat-paid"
            prefix="₹"
            value={paidAmount}
            placeholder="10000"
            onValue={(v) => onChange({ paidAmount: v })}
          />
        </Field>
      </div>
      <Field id="cp-mat-supplier" label={ms.supplierLabel[lang]}>
        <TextInput
          id="cp-mat-supplier"
          value={supplier}
          onValue={(v) => onChange({ supplier: v })}
        />
      </Field>
    </>
  );
}

function NameUnitQtyDateFields({
  draft,
  lang,
  onPatch,
}: {
  draft: MaterialDraft;
  lang: SiteLanguage;
  onPatch: (next: Partial<MaterialDraft>) => void;
}) {
  return (
    <>
      <div class={css.stageInputsGrid}>
        <Field id="cp-mat-name" label={ms.materialNameLabel[lang]}>
          <TextInput
            id="cp-mat-name"
            value={draft.material}
            onValue={(v) => onPatch({ material: v })}
          />
        </Field>
        <Field id="cp-mat-unit" label={ms.materialUnitLabel[lang]}>
          <TextInput id="cp-mat-unit" value={draft.unit} onValue={(v) => onPatch({ unit: v })} />
        </Field>
      </div>
      <div class={css.stageInputsGrid}>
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
            class={css.dateInput}
            value={draft.date}
            onInput={(e) => {
              if (e.currentTarget.value) onPatch({ date: e.currentTarget.value });
            }}
          />
        </Field>
      </div>
    </>
  );
}

export function SiteMaterialForm({
  stages,
  todayIso,
  lang,
  busy,
  onSave,
}: {
  stages: SiteStage[];
  todayIso: string;
  lang: SiteLanguage;
  busy: boolean;
  onSave: (entry: MaterialMovement) => Promise<void>;
}) {
  const { draft, patch, receipt, handleSubmit, error } = useMaterialDraft({
    todayIso,
    lang,
    busy,
    onSave,
  });
  const stageOptions = [
    { value: '', label: ms.noStageOption[lang] },
    ...stages.map((st) => ({ value: st.id, label: stageOptionLabel(st, lang) })),
  ];

  return (
    <form class={css.formCard} onSubmit={handleSubmit}>
      <h3 class={css.heroHeading}>{ms.addMaterialHeading[lang]}</h3>
      <KindAndPresetRow
        kind={draft.kind}
        material={draft.material}
        lang={lang}
        onKind={(kind) => patch({ kind })}
        onPickPreset={(material, unit) => patch({ material, unit })}
      />
      {draft.kind === 'received' && (
        <ReceiptFields form={receipt} lang={lang} busy={busy} material={draft.material} />
      )}
      <NameUnitQtyDateFields draft={draft} lang={lang} onPatch={patch} />
      {draft.kind === 'received' && (
        <ReceivedPaymentFields
          amount={draft.amount}
          paidAmount={draft.paidAmount}
          supplier={draft.supplier}
          lang={lang}
          onChange={patch}
        />
      )}
      <div class={css.stageInputsGrid}>
        <Field id="cp-mat-stage" label={ms.stageLinkLabel[lang]}>
          <Select
            id="cp-mat-stage"
            value={draft.stageId}
            options={stageOptions}
            onValue={(v) => patch({ stageId: v })}
          />
        </Field>
        <Field id="cp-mat-note" label={ms.noteLabel[lang]}>
          <TextInput id="cp-mat-note" value={draft.note} onValue={(v) => patch({ note: v })} />
        </Field>
      </div>
      {error && (
        <InlineAlert tone="danger" role="alert">
          <p>{error}</p>
        </InlineAlert>
      )}
      <div>
        <Button
          type="submit"
          variant="primary"
          class={css.primaryCta}
          disabled={busy || receipt.busy}
        >
          {ms.saveMaterialBtn[lang]}
        </Button>
      </div>
    </form>
  );
}

function useMaterialDraft({
  todayIso,
  lang,
  busy,
  onSave,
}: Omit<Parameters<typeof SiteMaterialForm>[0], 'stages'>) {
  const [draft, setDraft] = useState<MaterialDraft>(() => ({
    date: todayIso,
    kind: 'received',
    material: 'cement',
    unit: 'bag',
    quantity: '',
    amount: '',
    paidAmount: '',
    supplier: '',
    stageId: '',
    note: '',
  }));
  const [error, setError] = useState('');

  const patch = (next: Partial<MaterialDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    if (error) setError('');
  };

  const receipt = useReceipt(lang, onSave);
  const handleSubmit = async (event: Event) => {
    event.preventDefault();
    const res = validateMaterialDraft(draft, lang);
    if (res.error || !res.entry) return setError(res.error ?? ms.qtyError[lang]);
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
