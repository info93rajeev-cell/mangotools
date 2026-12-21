import { Button } from '../../../primitives/Button.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import css from './sitePlanner.module.css';
import { type BiText, pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

export type StubTabId = 'work' | 'labour' | 'materials' | 'money';

const STUB_TITLES: Record<StubTabId, BiText> = {
  work: s.tabWork,
  labour: s.tabLabour,
  materials: s.tabMaterials,
  money: s.tabMoney,
};

interface SiteSectionStubProps {
  tab: StubTabId;
  lang: SiteLanguage;
  onBackToToday: () => void;
}

export function SiteSectionStub({ tab, lang, onBackToToday }: SiteSectionStubProps) {
  return (
    <section class={`${css.stubCard} no-print`} aria-labelledby={`stub-${tab}`}>
      <h2 id={`stub-${tab}`} class={css.heroHeading}>
        {pickText(STUB_TITLES[tab], lang)}
      </h2>
      <p class={css.leadText}>{pickText(s.sectionNextStepNote, lang)}</p>
      <Button variant="primary" class={css.primaryCta} onClick={onBackToToday}>
        <Icon name="calendar" />
        <span>{pickText(s.backToTodayBtn, lang)}</span>
      </Button>
    </section>
  );
}
