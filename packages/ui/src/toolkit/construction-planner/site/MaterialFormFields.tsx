import type { MaterialMovement, SiteManagement, SiteStage } from '@mangotools/runtime';
import type { ComponentChildren } from 'preact';
import { Field } from '../../../primitives/Field.tsx';
import { NumberField, Select, TextInput } from '../../../primitives/inputs.tsx';
import { billState } from './billPayments.ts';
import { materialName, storedMaterial, storedUnit, unitName } from './materialNames.ts';
import {
  CIVIL_PRESETS,
  ELECTRICAL_PRESETS,
  type MaterialPreset,
  PLUMBING_PRESETS,
  presetFor,
} from './materialPresets.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { PaidChoice } from './PaidChoice.tsx';
import { money } from './savedLine.ts';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import { MATERIAL_PRESET_LABELS, siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { floorLabel, stageTemplateById } from './stageStrings.ts';
import type { useMaterialDraft } from './useMaterialDraft.ts';

export function ChipRow<T extends string>(props: {
  label: string;
  items: readonly { id: T; label: string }[];
  active: string;
  disabled?: boolean;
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
            disabled={props.disabled}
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

type Form = ReturnType<typeof useMaterialDraft>;
interface Props {
  form: Form;
  lang: SiteLanguage;
}

/** Building items are always in view; wiring and piping items open on a press. */
export function PresetChips({ form, lang }: Props) {
  const active = form.draft.material.toLowerCase();
  const row = (label: string, presets: readonly MaterialPreset[]) => (
    <ChipRow
      label={label}
      items={presets.map(({ id }) => ({ id, label: MATERIAL_PRESET_LABELS[id]?.[lang] ?? id }))}
      active={active}
      onPick={(id) => form.patch({ material: id, unit: presetFor(id)?.unit ?? '' })}
    />
  );
  const group = (label: string, presets: readonly MaterialPreset[]) => (
    <details class={`${page.more} ${page.wide}`} open={presets.some((p) => p.id === active)}>
      <summary>{label}</summary>
      {row(label, presets)}
    </details>
  );
  return (
    <>
      {row(pg.colMaterial[lang], CIVIL_PRESETS)}
      {group(mt.groupElectrical[lang], ELECTRICAL_PRESETS)}
      {group(mt.groupPlumbing[lang], PLUMBING_PRESETS)}
    </>
  );
}

export function NameAndQuantity({ form, lang }: Props) {
  const { id, draft, patch, errors } = form;
  return (
    <>
      <Field id={`${id}-name`} label={ms.materialNameLabel[lang]} error={errors.of('name')}>
        <TextInput
          id={`${id}-name`}
          value={materialName(draft.material, lang)}
          onValue={(v) => form.rename(storedMaterial(v))}
        />
      </Field>
      <Field id={`${id}-unit`} label={ms.materialUnitLabel[lang]} error={errors.of('unit')}>
        <TextInput
          id={`${id}-unit`}
          value={unitName(draft.unit, lang)}
          onValue={(v) => form.typeUnit(storedUnit(v))}
        />
      </Field>
      <Field id={`${id}-qty`} label={ms.quantityLabel[lang]} error={errors.of('qty')}>
        <NumberField
          id={`${id}-qty`}
          value={draft.quantity}
          placeholder={`${mt.eg[lang]} 50`}
          onValue={(v) => patch({ quantity: v })}
        />
      </Field>
      <Field id={`${id}-date`} label={ms.dateLabel[lang]} error={errors.of('date')}>
        <input
          id={`${id}-date`}
          type="date"
          max={localTodayIso()}
          class={css.dateInput}
          value={draft.date}
          onInput={(e) => {
            if (e.currentTarget.value) patch({ date: e.currentTarget.value });
          }}
        />
      </Field>
    </>
  );
}

export function SupplierField({ form, lang }: Props) {
  return (
    <Field id={`${form.id}-supplier`} label={ms.supplierLabel[lang]}>
      <TextInput
        id={`${form.id}-supplier`}
        value={form.draft.supplier}
        onValue={(v) => form.patch({ supplier: v })}
      />
    </Field>
  );
}

/** Money still owed to a shop is useless without the shop's name, so it is asked up front. */
export const onCredit = (mode: string | undefined) => mode === 'part' || mode === 'none';

export function BillFields({ form, lang }: Props) {
  const { id, draft, patch, errors } = form;
  return (
    <>
      <Field id={`${id}-amount`} label={ms.billAmountLabel[lang]} error={errors.of('amount')}>
        <NumberField
          id={`${id}-amount`}
          prefix="₹"
          value={draft.amount}
          placeholder={`${mt.eg[lang]} 20400.50`}
          onValue={(v) => patch({ amount: v })}
        />
      </Field>
      {draft.amount.trim() !== '' && (
        <PaidChoice
          id={id}
          mode={draft.paidMode}
          amount={draft.paidAmount}
          lang={lang}
          error={errors.of('paid')}
          onPatch={patch}
        />
      )}
      {draft.amount.trim() !== '' && onCredit(draft.paidMode) && (
        <div class={page.wide}>
          <SupplierField form={form} lang={lang} />
        </div>
      )}
    </>
  );
}

/** Goods sent back can lower a bill that is not fully paid. */
export function ReturnFields({ form, lang, site }: Props & { site: SiteManagement }) {
  const { id, draft, patch, errors } = form;
  const bills = site.materials.filter(
    (m) =>
      m.amount &&
      m.material.trim().toLowerCase() === draft.material.trim().toLowerCase() &&
      (billState(m).remaining > 0n || m.id === draft.cutBill),
  );
  if (!bills.length) return null;
  const label = (m: MaterialMovement) =>
    [
      m.supplier,
      formatSiteDate(m.date, lang),
      `${ms.billAmountLabel[lang].split(' ₹')[0]} ${money(billState(m).remaining)}`,
    ]
      .filter(Boolean)
      .join(' · ');
  return (
    <>
      <div class={page.wide}>
        <Field id={`${id}-bill`} label={mt.cutBill[lang]}>
          <Select
            id={`${id}-bill`}
            value={draft.cutBill ?? ''}
            options={[
              { value: '', label: mt.cutNone[lang] },
              ...bills.map((m) => ({ value: m.id, label: label(m) })),
            ]}
            onValue={(v) => patch({ cutBill: v, ...(v ? {} : { cutAmount: '' }) })}
          />
        </Field>
      </div>
      {draft.cutBill && (
        <div class={page.wide}>
          <Field id={`${id}-cut`} label={mt.cutAmount[lang]} error={errors.of('cut')}>
            <NumberField
              id={`${id}-cut`}
              prefix="₹"
              value={draft.cutAmount ?? ''}
              onValue={(v) => patch({ cutAmount: v })}
            />
          </Field>
        </div>
      )}
    </>
  );
}

function stageOptionLabel(stage: SiteStage, lang: SiteLanguage): string {
  const base = stage.customName ?? stageTemplateById(stage.templateId)?.[lang] ?? stage.templateId;
  const fl = floorLabel(stage.floor, lang);
  return fl ? `${base} (${fl})` : base;
}

export function OptionalFields({
  form,
  lang,
  stages,
  children,
}: Props & { stages: SiteStage[]; children: ComponentChildren }) {
  const { id, draft, patch } = form;
  const stageOptions = [
    { value: '', label: ms.noStageOption[lang] },
    ...stages.map((st) => ({ value: st.id, label: stageOptionLabel(st, lang) })),
  ];
  const supplierShown = draft.amount.trim() !== '' && onCredit(draft.paidMode);
  return (
    <details class={`${page.more} ${page.wide}`} open={form.typed.restored}>
      <summary>{pg.moreOptional[lang]}</summary>
      <div class={page.moreBody}>
        {draft.kind === 'received' && !supplierShown && <SupplierField form={form} lang={lang} />}
        <Field id={`${id}-stage`} label={ms.stageLinkLabel[lang]}>
          <Select
            id={`${id}-stage`}
            value={draft.stageId}
            options={stageOptions}
            onValue={(v) => patch({ stageId: v })}
          />
        </Field>
        <Field id={`${id}-note`} label={ms.noteLabel[lang]}>
          <TextInput id={`${id}-note`} value={draft.note} onValue={(v) => patch({ note: v })} />
        </Field>
        {children}
      </div>
    </details>
  );
}
