import type { SiteRole } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { constructionPlannerStrings as t } from '../constructionPlannerStrings.ts';
import type { PlannerTab, SiteTab, WorkspaceTab } from '../types.ts';
import { type OwnerMenuTools, OwnerSheetActions } from './SiteModeBar.tsx';
import css from './sitePlanner.module.css';
import { type BiText, pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

interface SiteNavItem {
  id: WorkspaceTab;
  label: string;
  icon: string;
}

const PRIMARY_SITE_TABS: { id: SiteTab; text: BiText; icon: string }[] = [
  { id: 'today', text: s.tabToday, icon: 'calendar' },
  { id: 'work', text: s.tabWork, icon: 'route' },
  { id: 'labour', text: s.tabLabour, icon: 'users' },
  { id: 'materials', text: s.tabMaterials, icon: 'package' },
  { id: 'money', text: s.tabMoney, icon: 'coins' },
];

const EXTRA_SITE_TAB: { id: SiteTab; text: BiText; icon: string } = {
  id: 'site-drawings',
  text: s.tabSiteDrawings,
  icon: 'file-text',
};

const ENGINEER_TABS: { id: PlannerTab; label: string; icon: string }[] = [
  { id: 'setup', label: t.tabSetup, icon: 'settings' },
  { id: 'drawings', label: t.tabDrawings, icon: 'file-text' },
  { id: 'concrete-rebar', label: t.tabConcreteRebar, icon: 'table-2' },
  { id: 'bbs', label: t.tabBbs, icon: 'layers' },
  { id: 'revisions', label: t.tabRevisions, icon: 'chart-column' },
];

interface SiteNavigationProps {
  role: SiteRole;
  activeTab: WorkspaceTab;
  lang: SiteLanguage;
  ownerTools?: OwnerMenuTools;
  onSwitchRole?: (role: SiteRole) => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  placement?: 'top' | 'bottom' | 'both';
}

export function SiteNavigation({
  role,
  activeTab,
  lang,
  ownerTools,
  onSwitchRole,
  onSelectTab,
  placement = 'both',
}: SiteNavigationProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moreOpen]);

  const siteItems: SiteNavItem[] = [...PRIMARY_SITE_TABS, EXTRA_SITE_TAB].map((item) => ({
    id: item.id,
    label: pickText(item.text, lang),
    icon: item.icon,
  }));
  const engineerItems: SiteNavItem[] =
    role === 'engineer'
      ? ENGINEER_TABS.map((item) => ({ id: item.id, label: item.label, icon: item.icon }))
      : [];
  const overflowItems: SiteNavItem[] = [
    {
      id: EXTRA_SITE_TAB.id,
      label: pickText(EXTRA_SITE_TAB.text, lang),
      icon: EXTRA_SITE_TAB.icon,
    },
    ...engineerItems,
  ];
  const select = (tab: WorkspaceTab) => {
    setMoreOpen(false);
    onSelectTab(tab);
  };

  return (
    <>
      {placement !== 'bottom' && (
        <DesktopTabBar
          lang={lang}
          activeTab={activeTab}
          siteItems={siteItems}
          engineerItems={engineerItems}
          onSelect={select}
        />
      )}
      {placement !== 'top' && (
        <MobileBottomBar
          lang={lang}
          activeTab={activeTab}
          moreOpen={moreOpen}
          overflowItems={overflowItems}
          ownerTools={role === 'owner' ? ownerTools : undefined}
          onSwitchRole={onSwitchRole}
          onToggleMore={() => setMoreOpen((open) => !open)}
          onCloseMore={() => setMoreOpen(false)}
          onSelect={select}
        />
      )}
    </>
  );
}

function DesktopTabBar({
  lang,
  activeTab,
  siteItems,
  engineerItems,
  onSelect,
}: {
  lang: SiteLanguage;
  activeTab: WorkspaceTab;
  siteItems: SiteNavItem[];
  engineerItems: SiteNavItem[];
  onSelect: (tab: WorkspaceTab) => void;
}) {
  return (
    <nav class={`${css.desktopNav} no-print`} aria-label={pickText(s.navLabel, lang)}>
      <div class={css.desktopTabList} role="tablist">
        {siteItems.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            class={css.desktopTab}
            onClick={() => onSelect(tab.id)}
          >
            <Icon name={tab.icon} />
            <span>{tab.label}</span>
          </button>
        ))}
        {engineerItems.length > 0 && <span class={css.navDivider} aria-hidden="true" />}
        {engineerItems.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            class={css.desktopTab}
            onClick={() => onSelect(tab.id)}
          >
            <Icon name={tab.icon} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

function MobileBottomBar({
  lang,
  activeTab,
  moreOpen,
  overflowItems,
  ownerTools,
  onSwitchRole,
  onToggleMore,
  onCloseMore,
  onSelect,
}: {
  lang: SiteLanguage;
  activeTab: WorkspaceTab;
  moreOpen: boolean;
  overflowItems: SiteNavItem[];
  ownerTools?: OwnerMenuTools;
  onSwitchRole?: (role: SiteRole) => void;
  onToggleMore: () => void;
  onCloseMore: () => void;
  onSelect: (tab: WorkspaceTab) => void;
}) {
  const isMoreActive = overflowItems.some((item) => item.id === activeTab);
  return (
    <div class={`${css.mobileNavWrap} no-print`}>
      {moreOpen && (
        <MoreOverflowSheet
          lang={lang}
          activeTab={activeTab}
          items={overflowItems}
          ownerTools={ownerTools}
          onSwitchRole={onSwitchRole}
          onClose={onCloseMore}
          onSelect={onSelect}
        />
      )}
      <nav class={css.mobileBottomBar} aria-label={pickText(s.navLabel, lang)}>
        {PRIMARY_SITE_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              class={css.mobileTabBtn}
              aria-current={selected ? 'page' : undefined}
              onClick={() => onSelect(tab.id)}
            >
              <Icon name={tab.icon} />
              <span>{pickText(tab.text, lang)}</span>
            </button>
          );
        })}
        <button
          type="button"
          class={css.mobileTabBtn}
          aria-expanded={moreOpen}
          aria-controls="site-more-sheet"
          aria-pressed={isMoreActive}
          onClick={onToggleMore}
        >
          <Icon name="ellipsis" />
          <span>{pickText(s.tabMore, lang)}</span>
        </button>
      </nav>
    </div>
  );
}

function MoreOverflowSheet({
  lang,
  activeTab,
  items,
  ownerTools,
  onSwitchRole,
  onClose,
  onSelect,
}: {
  lang: SiteLanguage;
  activeTab: WorkspaceTab;
  items: SiteNavItem[];
  ownerTools?: OwnerMenuTools;
  onSwitchRole?: (role: SiteRole) => void;
  onClose: () => void;
  onSelect: (tab: WorkspaceTab) => void;
}) {
  return (
    <>
      <button
        type="button"
        class={css.moreSheetBackdrop}
        aria-label={t.btnClose}
        onClick={onClose}
      />
      <div
        id="site-more-sheet"
        class={css.moreSheet}
        role="dialog"
        aria-label={pickText(s.moreMenuTitle, lang)}
      >
        <div class={css.moreSheetHeader}>
          <h3>{pickText(s.moreMenuTitle, lang)}</h3>
          <Button variant="ghost" icon="x" onClick={onClose}>
            {t.btnClose}
          </Button>
        </div>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            class={css.moreSheetItem}
            aria-current={activeTab === item.id ? 'page' : undefined}
            onClick={() => onSelect(item.id)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
        {ownerTools && (
          <OwnerSheetActions
            lang={lang}
            ownerTools={ownerTools}
            onSwitchRole={onSwitchRole}
            onClose={onClose}
          />
        )}
      </div>
    </>
  );
}
