import { Icon } from '../../primitives/Icon.tsx';
import styles from './constructionPlanner.module.css';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { PlannerTab } from './types.ts';

interface WorkflowRoadmapProps {
  lang?: SiteLanguage;
  onStepClick: (tab: PlannerTab) => void;
}

export function WorkflowRoadmap({ lang = 'en', onStepClick }: WorkflowRoadmapProps) {
  const steps = [
    {
      num: 1,
      icon: 'layers' as const,
      title: engineerText(es.step1Title, lang),
      desc: engineerText(es.step1Desc, lang),
      targetTab: 'setup' as const,
      isReady: true,
    },
    {
      num: 2,
      icon: 'box' as const,
      title: engineerText(es.step2Title, lang),
      desc: engineerText(es.step2Desc, lang),
      targetTab: 'drawings' as const,
      isReady: true,
    },
    {
      num: 3,
      icon: 'table-2' as const,
      title: engineerText(es.step3Title, lang),
      desc: engineerText(es.step3Desc, lang),
      targetTab: 'concrete-rebar' as const,
      isReady: true,
    },
    {
      num: 4,
      icon: 'files' as const,
      title: engineerText(es.step4Title, lang),
      desc: engineerText(es.step4Desc, lang),
      targetTab: 'bbs' as const,
      isReady: true,
    },
    {
      num: 5,
      icon: 'circle-check' as const,
      title: engineerText(es.step5Title, lang),
      desc: engineerText(es.step5Desc, lang),
      targetTab: 'revisions' as const,
      isReady: true,
    },
    {
      num: 6,
      icon: 'file-text' as const,
      title: engineerText(es.step6Title, lang),
      desc: engineerText(es.step6Desc, lang),
      targetTab: 'revisions' as const,
      isReady: true,
    },
  ];

  return (
    <section class={styles.roadmapCard} aria-labelledby="roadmap-heading">
      <div class={styles.cardHeader}>
        <div class={styles.cardHeaderTitle}>
          <span class={styles.cardIconBlue}>
            <Icon name="route" />
          </span>
          <div>
            <h2 id="roadmap-heading" class={styles.cardTitle}>
              {engineerText(es.roadmapTitle, lang)}
            </h2>
            <p class={styles.cardSubtitle}>{engineerText(es.roadmapSubtitle, lang)}</p>
          </div>
        </div>
      </div>

      <div class={styles.roadmapStepsTrack}>
        {steps.map((step, idx) => (
          <div key={step.num} class={styles.roadmapStepCol}>
            <button
              type="button"
              class={`${styles.roadmapPill} ${step.isReady ? styles.roadmapPillActive : ''}`}
              onClick={() => onStepClick(step.targetTab)}
            >
              <span class={styles.stepNumCircle}>{step.num}</span>
              <span class={styles.stepPillIcon}>
                <Icon name={step.icon} />
              </span>
              <div class={styles.stepTextWrap}>
                <span class={styles.stepTitle}>{step.title}</span>
                <span class={styles.stepDesc}>{step.desc}</span>
              </div>
            </button>
            {idx < steps.length - 1 && (
              <span class={styles.stepArrow} aria-hidden="true">
                <Icon name="arrow-right" />
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
