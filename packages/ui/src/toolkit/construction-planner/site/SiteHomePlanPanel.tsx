import type { HomePlanInput } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { HomePlanMaterials, HomePlanStages } from './HomePlanTables.tsx';
import { parseValidMoney } from './materialsMoneyActions.ts';
import { type EngineResponse, runHomePlan } from './siteEngineAdapter.ts';
import type { HomePlanOutput } from './siteEngineSchemas.ts';
import { MATERIAL_PRESET_LABELS, siteMoneyStrings as my } from './siteMaterialsMoneyStrings.ts';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';
import { siteStrings as s } from './siteStrings.ts';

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
    if (!plan) {
      setPlanRes(null);
      return;
    }
    // A wrong rate keeps the last table, so the rate box stays on screen.
    if (rateValidation.error) return;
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
      <HomePlanMaterials
        output={planRes?.ok ? planRes.output : null}
        lang={lang}
        rates={rates}
        onRate={(id, val) => setRates((prev) => ({ ...prev, [id]: val }))}
      />
      {rateValidation.error && (
        <InlineAlert tone="danger" role="alert">
          <p>{s.step5Error[lang]}</p>
        </InlineAlert>
      )}
      {planRes && !planRes.ok && (
        <InlineAlert tone="danger" role="alert">
          <p>{planRes.errorMessage}</p>
        </InlineAlert>
      )}
      {planRes?.ok && <HomePlanStages budgetByPhase={planRes.output.budgetByPhase} lang={lang} />}
    </div>
  );
}
