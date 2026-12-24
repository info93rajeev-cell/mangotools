import type { HomePlanInput } from '@mangotools/runtime';
import { useEffect, useRef } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { useBackLayer } from '../useBackLayer.ts';
import {
  AreaStep,
  BudgetStep,
  DrawingsStep,
  NameStep,
  StartDateStep,
  StoreysStep,
} from './OwnerWizardSteps.tsx';
import menuCss from './projectMenu.module.css';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import {
  type OwnerWizardResult,
  stepHeadingText,
  TOTAL_WIZARD_STEPS,
  useOwnerWizardState,
} from './useOwnerWizard.ts';
import { wizardStrings as wz } from './wizardStrings.ts';

export type { OwnerWizardResult };

interface OwnerSetupWizardProps {
  lang: SiteLanguage;
  busy: boolean;
  initialName?: string;
  initialPlan?: HomePlanInput;
  /** Floors chosen in the project form, before a site plan exists. */
  initialStoreys?: number;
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
  /** Typing answers the error or the question that was on the screen. */
  const then =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      state.setError('');
      state.setQuestion('');
    };
  if (state.step === 1) {
    return (
      <NameStep
        lang={lang}
        value={state.projectName}
        error={state.error}
        onChange={then(state.setProjectName)}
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
        onChangeArea={then(state.setAreaInput)}
        onChangeUnit={then(state.changeUnit)}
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
        onChange={then(state.setStartDate)}
      />
    );
  }
  if (state.step === 5) {
    return (
      <BudgetStep
        lang={lang}
        value={state.budget}
        error={state.error}
        onChange={then(state.setBudget)}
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

/** Back is always at the left, the main button at the right, and skipping is a link below. */
function WizardButtons({
  state,
  lang,
  busy,
  editing,
  goBack,
}: {
  state: ReturnType<typeof useOwnerWizardState>;
  lang: SiteLanguage;
  busy: boolean;
  editing: boolean;
  goBack: () => void;
}) {
  const last = state.step === TOTAL_WIZARD_STEPS;
  const finish = editing ? wz.saveChanges[lang] : pickText(s.finishSetupBtn, lang);
  const main = last ? finish : pickText(s.nextBtn, lang);
  const skip = () => {
    if (last) return void state.submitPlan(true, false);
    state.setBudget('');
    state.setError('');
    state.setQuestion('');
    state.setStep(6);
  };
  const skipText = state.drawings.length
    ? s.skipDrawingsDiscardBtn[lang]
    : wz.withoutDrawings[lang];
  return (
    <>
      {last && editing && <p class={css.leadText}>{wz.entriesStay[lang]}</p>}
      <div class={css.wizardActions}>
        {state.step > 1 && (
          <Button variant="secondary" disabled={busy} onClick={goBack}>
            {pickText(s.backBtn, lang)}
          </Button>
        )}
        <div class={css.wizardActionEnd}>
          <Button type="submit" variant="primary" disabled={busy} class={css.primaryCta}>
            {state.question ? wz.yesRight[lang] : main}
          </Button>
        </div>
      </div>
      {(state.step === 5 || (last && !editing) || (last && state.drawings.length > 0)) && (
        <div class={menuCss.skipRow}>
          <Button variant="ghost" size="sm" disabled={busy} onClick={skip}>
            {last ? skipText : pickText(s.skipBtn, lang)}
          </Button>
        </div>
      )}
    </>
  );
}

export function OwnerSetupWizard({
  lang,
  busy,
  initialName = '',
  initialPlan,
  initialStoreys,
  onCancel,
  onComplete,
}: OwnerSetupWizardProps) {
  const state = useOwnerWizardState(lang, initialName, onComplete, initialPlan, initialStoreys);
  const goBack = () => {
    state.setError('');
    state.setQuestion('');
    state.setStep(state.step - 1);
  };
  // The phone's back button goes one step back, and from the first step out of the setup.
  useBackLayer(state.step, () => (state.step > 1 ? goBack() : onCancel()));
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
        {state.question && (
          <InlineAlert tone="warning" role="alert">
            <p>{state.question}</p>
          </InlineAlert>
        )}
        <WizardButtons {...{ state, lang, busy, goBack }} editing={Boolean(initialPlan)} />
      </form>
    </section>
  );
}
