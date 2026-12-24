import { NumberField } from '../../../primitives/inputs.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { screenNumber } from '../quantityFormat.ts';
import { CIVIL_PRESETS, type CivilPreset } from './materialPresets.ts';
import css from './ownerPage.module.css';
import type { HomePlanOutput } from './siteEngineSchemas.ts';
import { formatInr } from './siteFormat.ts';
import {
  MATERIAL_PRESET_LABELS,
  MATERIAL_UNIT_LABELS,
  siteMoneyStrings as my,
} from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { STAGE_PHASES } from './stageStrings.ts';

interface MaterialsProps {
  output: HomePlanOutput | null;
  lang: SiteLanguage;
  rates: Record<string, string>;
  onRate: (id: CivilPreset['id'], value: string) => void;
}

function unitText(unit: string, lang: SiteLanguage): string {
  const key = unit === 'bag' && lang === 'en' ? 'bags' : unit;
  return MATERIAL_UNIT_LABELS[key]?.[lang] ?? unit;
}

/** The unit stays on the same line as its number. */
function quantityRange(low: string, high: string, unit: string): string {
  const last = `${screenNumber(high, 0)} ${unit}`.replaceAll(' ', '\u00a0');
  return `${screenNumber(low, 0)} – ${last}`;
}

function MaterialRow({ preset, ...props }: MaterialsProps & { preset: CivilPreset }) {
  const { output, lang, rates, onRate } = props;
  const row = output?.ranges[preset.id];
  const name = MATERIAL_PRESET_LABELS[preset.id]?.[lang] ?? preset.id;
  const per = `${my.ratePerUnitSuffix[lang]} ${preset.rateUnitLabel[lang]}`;
  return (
    <tr data-plan-material={preset.id}>
      <th scope="row">{name}</th>
      <td class={css.range}>
        {row ? quantityRange(row.low, row.high, unitText(preset.unit, lang)) : '-'}
      </td>
      <td class={css.rateCell}>
        <NumberField
          id={`rate-${preset.id}`}
          aria-label={`${name} (${per})`}
          title={per}
          value={rates[preset.id] ?? ''}
          onValue={(value) => onRate(preset.id, value)}
        />
      </td>
      <td class={css.range}>
        {row?.cost ? `${formatInr(row.cost.low)} – ${formatInr(row.cost.high)}` : '-'}
      </td>
    </tr>
  );
}

export function HomePlanMaterials(props: MaterialsProps) {
  const { output, lang } = props;
  return (
    <section class={css.card} aria-labelledby="home-plan-ranges-heading">
      <h3 id="home-plan-ranges-heading">
        {my.homePlanAreaPrefix[lang]}: {output ? `${output.totalAreaSqFt} sq ft` : '-'}
      </h3>
      <p class={css.muted}>{my.enterRateHint[lang]}</p>
      <table class={`${css.table} ${css.budget}`}>
        <thead>
          <tr>
            <th scope="col">{my.materialCol[lang]}</th>
            <th scope="col" class={css.range}>
              {my.quantityCol[lang]}
            </th>
            <th scope="col">{my.rateCol[lang]}</th>
            <th scope="col" class={css.range}>
              {my.costCol[lang]}
            </th>
          </tr>
        </thead>
        <tbody>
          {CIVIL_PRESETS.map((preset) => (
            <MaterialRow key={preset.id} preset={preset} {...props} />
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function HomePlanStages({
  budgetByPhase,
  lang,
}: {
  budgetByPhase: HomePlanOutput['budgetByPhase'];
  lang: SiteLanguage;
}) {
  return (
    <section class={css.card} aria-labelledby="home-plan-phases-heading">
      <h3 id="home-plan-phases-heading">
        <CardIcon name="chart-pie" />
        {my.phaseBudgetHeading[lang]}
      </h3>
      {budgetByPhase ? (
        <table class={`${css.table} ${css.budget}`}>
          <thead>
            <tr>
              <th scope="col">{my.stageCol[lang]}</th>
              <th scope="col" class={css.num}>
                %
              </th>
              <th scope="col" class={css.num}>
                {my.amountCol[lang]}
              </th>
            </tr>
          </thead>
          <tbody>
            {STAGE_PHASES.map((phase) => (
              <tr key={phase.id}>
                <th scope="row">{phase[lang]}</th>
                <td class={css.num}>{phase.budgetSharePercent}%</td>
                <td class={css.num}>{formatInr(budgetByPhase[phase.id])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p class={css.muted}>{my.noBudgetForSplit[lang]}</p>
      )}
    </section>
  );
}
