import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import styles from './constructionPlanner.module.css';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { PlannerTab } from './types.ts';

interface StageNoticeCardProps {
  activeTab: PlannerTab;
  lang?: SiteLanguage;
  onReturnToSetup: () => void;
}

export function StageNoticeCard({ activeTab, lang = 'en', onReturnToSetup }: StageNoticeCardProps) {
  if (activeTab === 'setup') return null;
  const titleMap: Record<Exclude<PlannerTab, 'setup'>, string> = {
    drawings: engineerText(es.tabDrawings, lang),
    'concrete-rebar': engineerText(es.tabConcreteRebar, lang),
    bbs: engineerText(es.tabBbs, lang),
    revisions: engineerText(es.tabRevisions, lang),
  };

  return (
    <section class={styles.stageNoticeCard} aria-label={titleMap[activeTab]}>
      <div class={styles.stageNoticeIconWrap}>
        <Icon name="clock" />
      </div>
      <div class={styles.stageNoticeContent}>
        <div class={styles.stageNoticeBadgeRow}>
          <span class={styles.stageNoticeStatus}>{engineerText(es.upcomingTag, lang)}</span>
        </div>
        <h2 class={styles.stageNoticeTitle}>{titleMap[activeTab]}</h2>
        <div class={styles.stageNoticeAction}>
          <Button variant="primary" onClick={onReturnToSetup}>
            {engineerText(es.backToSetupBtn, lang)}
          </Button>
        </div>
      </div>
    </section>
  );
}
