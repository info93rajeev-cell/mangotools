import type { ResolvedPreset } from '@mangotools/schemas';
import { useState } from 'preact/hooks';
import s from './cbmInputs.module.css';
import { type FreightBasis, FreightCostCard } from './FreightCostCard.tsx';
import f from './freightCostCard.module.css';
import { freightCostText as t } from './freightCostStrings.ts';
import type { PalletLoadingResult } from './palletLoadingModel.ts';

const fixed = (n: number, d: number) => (Number.isFinite(n) && n > 0 ? n.toFixed(d) : '');
const trim = (v: string) => (v.includes('.') ? v.replace(/\.?0+$/, '') : v);

/** Rate bases for a pallet shipment: per pallet, per m³ of loaded pallets, per kg gross. */
function palletBases(result: PalletLoadingResult, pallets: number, raw: string): FreightBasis[] {
  const d = result.loadedDimensions;
  const toM = d.unit === 'mm' ? 0.001 : d.unit === 'inch' ? 0.0254 : 0.01;
  const m3 = d.length * toM * d.width * toM * d.height * toM * pallets;
  const kg = result.weightBreakdown.totalGrossWeightKg * pallets;
  const cbm = trim(fixed(m3, 9));
  const gross = result.weightBreakdown.boxWeightKg > 0 ? trim(fixed(kg, 9)) : '';
  return [
    {
      id: 'per-pallet',
      label: 'Per pallet',
      unit: '/ pallet',
      quantity: result.totalBoxes ? raw : '',
      describe: `${pallets} pallet${pallets === 1 ? '' : 's'}`,
    },
    {
      id: 'per-cbm',
      label: 'Per CBM (m³)',
      unit: '/ m³',
      quantity: cbm,
      describe: `${trim(cbm)} m³`,
    },
    {
      id: 'per-kg',
      label: 'Per kg (gross weight)',
      unit: '/ kg',
      quantity: gross,
      describe: `${trim(gross)} kg gross`,
    },
  ];
}

/** Optional cost estimate under the pallet settings, using the user's own rate. */
export function PalletCostCard(props: {
  result: PalletLoadingResult;
  onSummary: (text: string) => void;
  preset?: ResolvedPreset;
}) {
  const [pallets, setPallets] = useState('1');
  const count = /^\d+(?:\.0{1,12})?$/.test(pallets) ? Number(pallets) : 0;
  const valid = count > 0 && count <= 100000;
  return (
    <FreightCostCard
      idPrefix="pallet-cost"
      preset={props.preset}
      onSummary={props.onSummary}
      countError={!valid}
      bases={palletBases(props.result, valid && props.result.totalBoxes ? count : 0, pallets)}
      extra={
        <div class={`${s.costFields} ${f.extra}`}>
          <label class={s.costField}>
            {t.pallets}
            <input
              inputMode="numeric"
              aria-invalid={!valid}
              maxLength={32}
              value={pallets}
              onInput={(e) => setPallets(e.currentTarget.value.trim())}
            />
          </label>
          <small>{t.palletsHelp}</small>
        </div>
      }
    />
  );
}
