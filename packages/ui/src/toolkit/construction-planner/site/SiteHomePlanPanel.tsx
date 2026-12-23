import type { HomePlanInput } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { NumberField } from '../../../primitives/inputs.tsx';
import { CIVIL_PRESETS } from './materialPresets.ts';
import { parseValidMoney } from './materialsMoneyActions.ts';
import { type EngineResponse, runHomePlan } from './siteEngineAdapter.ts';
import type { HomePlanOutput } from './siteEngineSchemas.ts';
import { formatInr } from './siteFormat.ts';
import { MATERIAL_PRESET_LABELS, siteMoneyStrings as my } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';
import { STAGE_PHASES } from './stageStrings.ts';

function validRatesPayload(rates: Record<string, string>): {
  clean: Record<string, string>;
  error: string;
} {
  const clean: Record<string, string> = {};
  for (const [k, raw] of Object.entries(rates)) {
    const t = raw.trim();
    if (!t) continue;
    const valid = parseValidMoney(t);
    if (!valid) {
      return { clean: {}, error: `${MATERIAL_PRESET_LABELS[k]?.hi ?? k}: ${t}` };
    }
    clean[k] = valid;
  }
  return { clean, error: '' };
}

function PhaseBudgetBreakdown({
  budgetByPhase,
  lang,
}: {
  budgetByPhase: HomePlanOutput['budgetByPhase'];
  lang: SiteLanguage;
}) {
  if (!budgetByPhase) {
    return (
      <section class={css.summaryPanel}>
        <h3 class={css.summaryPanelTitle}>{my.phaseBudgetHeading[lang]}</h3>
        <p class={css.leadText}>{my.noBudgetForSplit[lang]}</p>
      </section>
    );
  }
  return (
    <section class={css.summaryPanel} aria-labelledby="home-plan-phases-heading">
      <h3 id="home-plan-phases-heading" class={css.summaryPanelTitle}>
        {my.phaseBudgetHeading[lang]}
      </h3>
      {STAGE_PHASES.map((phase) => (
        <div key={phase.id} class={css.summaryRowBtn}>
          <span class={css.summaryRowLead}>{phase[lang]}</span>
          <span class={css.summaryRowValue}>
            <strong>{formatInr(budgetByPhase[phase.id])}</strong> ({phase.budgetSharePercent}%)
          </span>
        </div>
      ))}
    </section>
  );
}

export function SiteHomePlanPanel({
  plan,
  lang,
  onStartPlan,
}: {
  plan: HomePlanInput | undefined;
  lang: SiteLanguage;
  onStartPlan: () => void;
}) {
  const [rates, setRates] = useState<Record<string, string>>({});
  const [planRes, setPlanRes] = useState<EngineResponse<HomePlanOutput> | null>(null);
  const rateValidation = validRatesPayload(rates);

  useEffect(() => {
    if (!plan || rateValidation.error) {
      setPlanRes(null);
      return;
    }
    let alive = true;
    void runHomePlan(
      {
        builtUpAreaSqFtPerFloor: plan.builtUpAreaSqFtPerFloor,
        storeys: plan.storeys,
        totalBudget: plan.totalBudget,
        rates: rateValidation.clean,
      },
      lang,
    ).then((res) => {
      if (alive) setPlanRes(res);
    });
    return () => {
      alive = false;
    };
  }, [plan, lang, rateValidation.error, JSON.stringify(rateValidation.clean)]);

  if (!plan) {
    return (
      <section class={css.heroStage}>
        <h3 class={css.heroHeading}>{s.noPlanYetTitle[lang]}</h3>
        <p class={css.leadText}>{s.noPlanYetBody[lang]}</p>
        <div>
          <Button variant="primary" class={css.primaryCta} onClick={onStartPlan}>
            {s.setupPlanBtn[lang]}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div class={css.siteShell}>
      <InlineAlert tone="warning" role="note">
        <p>{my.homePlanWarning[lang]}</p>
      </InlineAlert>
      <section class={css.formCard} aria-labelledby="home-plan-rates-heading">
        <h3 id="home-plan-rates-heading" class={css.summaryPanelTitle}>
          {my.ratesHeading[lang]}
        </h3>
        <div class={css.stageInputsGrid}>
          {CIVIL_PRESETS.map((preset) => (
            <Field
              key={preset.id}
              id={`rate-${preset.id}`}
              label={`${MATERIAL_PRESET_LABELS[preset.id][lang]} (${my.ratePerUnitSuffix[lang]} ${preset.rateUnitLabel[lang]})`}
            >
              <NumberField
                id={`rate-${preset.id}`}
                prefix="₹"
                value={rates[preset.id] ?? ''}
                onValue={(val) => setRates((prev) => ({ ...prev, [preset.id]: val }))}
              />
            </Field>
          ))}
        </div>
        {rateValidation.error && (
          <InlineAlert tone="danger" role="alert">
            <p>{s.step5Error[lang]}</p>
          </InlineAlert>
        )}
      </section>
      {planRes && !planRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{planRes.errorMessage}</p>
        </InlineAlert>
      )}
      {planRes?.ok && (
        <>
          <section class={css.summaryPanel} aria-labelledby="home-plan-ranges-heading">
            <h3 id="home-plan-ranges-heading" class={css.summaryPanelTitle}>
              {my.homePlanAreaPrefix[lang]}: {planRes.output.totalAreaSqFt} sq ft
            </h3>
            {CIVIL_PRESETS.map((preset) => {
              const row = planRes.output.ranges[preset.id];
              return (
                <div key={preset.id} class={css.workerRowCard} data-plan-material={preset.id}>
                  <div class={css.workerRowTop}>
                    <span class={css.stageName}>{MATERIAL_PRESET_LABELS[preset.id][lang]}</span>
                    <strong>
                      {row.low} – {row.high} {row.unit}
                    </strong>
                  </div>
                  <p class={css.stageDateLine}>
                    {row.cost
                      ? `${my.costRangeLabel[lang]}: ${formatInr(row.cost.low)} – ${formatInr(row.cost.high)}`
                      : my.enterRateHint[lang]}
                  </p>
                </div>
              );
            })}
          </section>
          <PhaseBudgetBreakdown budgetByPhase={planRes.output.budgetByPhase} lang={lang} />
        </>
      )}
    </div>
  );
}
