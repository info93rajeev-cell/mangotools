import type { HomePlanInput } from '@mangotools/runtime';
import { useEffect, useRef } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import {
  AreaStep,
  BudgetStep,
  DrawingsStep,
  NameStep,
  StartDateStep,
  StoreysStep,
} from './OwnerWizardSteps.tsx';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import {
  type OwnerWizardResult,
  stepHeadingText,
  TOTAL_WIZARD_STEPS,
  useOwnerWizardState,
} from './useOwnerWizard.ts';

export type { OwnerWizardResult };

interface OwnerSetupWizardProps {
  lang: SiteLanguage;
  busy: boolean;
  initialName?: string;
  initialPlan?: HomePlanInput;
  onCancel: () => void;
  onComplete: (result: OwnerWizardResult) => Promise<void>;
}

function WizardStepBody({
  state,
  lang,
}: {
  state: ReturnType<typeof useOwnerWizardState>;
  lang: SiteLanguage;
}) {
  const clear = () => {
    if (state.error) state.setError('');
  };
  if (state.step === 1) {
    return (
      <NameStep
        lang={lang}
        value={state.projectName}
        error={state.error}
        onChange={(v) => {
          state.setProjectName(v);
          clear();
        }}
      />
    );
  }
  if (state.step === 2) {
    return (
      <AreaStep
        lang={lang}
        areaInput={state.areaInput}
        areaUnit={state.areaUnit}
        error={state.error}
        onChangeArea={(v) => {
          state.setAreaInput(v);
          clear();
        }}
        onChangeUnit={(u) => {
          state.setAreaUnit(u);
          clear();
        }}
      />
    );
  }
  if (state.step === 3) {
    return <StoreysStep lang={lang} storeys={state.storeys} onChange={state.setStoreys} />;
  }
  if (state.step === 4) {
    return (
      <StartDateStep
        lang={lang}
        value={state.startDate}
        error={state.error}
        onChange={(v) => {
          state.setStartDate(v);
          clear();
        }}
      />
    );
  }
  if (state.step === 5) {
    return (
      <BudgetStep
        lang={lang}
        value={state.budget}
        error={state.error}
        onChange={(v) => {
          state.setBudget(v);
          clear();
        }}
      />
    );
  }
  return (
    <DrawingsStep
      lang={lang}
      fileNames={state.drawings.map((d) => d.file.name)}
      error={state.error}
      onSelectFiles={(files) => void state.selectFiles(files)}
    />
  );
}

export function OwnerSetupWizard({
  lang,
  busy,
  initialName = '',
  initialPlan,
  onCancel,
  onComplete,
}: OwnerSetupWizardProps) {
  const state = useOwnerWizardState(lang, initialName, onComplete, initialPlan);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [state.step]);

  const progressPct = Math.round((state.step / TOTAL_WIZARD_STEPS) * 100);
  return (
    <section class={`${css.wizardCard} no-print`} aria-labelledby="cp-wizard-heading">
      <div class={css.wizardMeta}>
        <span class={css.stepCounter}>
          {lang === 'hi'
            ? `${TOTAL_WIZARD_STEPS} ${pickText(s.ofWord, lang)} ${pickText(s.stepPrefix, lang)} ${state.step}`
            : `${pickText(s.stepPrefix, lang)} ${state.step} ${pickText(s.ofWord, lang)} ${TOTAL_WIZARD_STEPS}`}
        </span>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          {pickText(s.cancelWizardBtn, lang)}
        </Button>
      </div>
      <div class={css.progressTrack} aria-hidden="true">
        <div class={css.progressFill} style={{ width: `${progressPct}%` }} />
      </div>
      <h2 id="cp-wizard-heading" ref={headingRef} tabIndex={-1} class={css.stepHeading}>
        {stepHeadingText(state.step, lang, state.areaUnit)}
      </h2>
      <form class={css.siteShell} onSubmit={state.handleNext}>
        {(state.step === 3 || state.error.includes(':') || state.error.includes('रिकॉर्ड')) &&
          state.error && (
            <InlineAlert tone="danger" role="alert">
              <p>{state.error}</p>
            </InlineAlert>
          )}
        <WizardStepBody state={state} lang={lang} />
        <div class={css.wizardActions}>
          {state.step > 1 && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                state.setError('');
                state.setStep(state.step - 1);
              }}
            >
              {pickText(s.backBtn, lang)}
            </Button>
          )}
          <div class={css.wizardActionEnd}>
            <Button type="submit" variant="primary" disabled={busy} class={css.primaryCta}>
              {state.step === TOTAL_WIZARD_STEPS
                ? pickText(s.finishSetupBtn, lang)
                : pickText(s.nextBtn, lang)}
            </Button>
            {state.step === 5 && (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  state.setBudget('');
                  state.setError('');
                  state.setStep(6);
                }}
              >
                {pickText(s.skipBtn, lang)}
              </Button>
            )}
            {state.step === 6 && (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => void state.submitPlan(true, false)}
              >
                {pickText(
                  state.drawings.length > 0 ? s.skipDrawingsDiscardBtn : s.skipDrawingsBtn,
                  lang,
                )}
              </Button>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
