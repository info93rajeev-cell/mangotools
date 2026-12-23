import type { SiteRole } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Icon } from '../../../primitives/Icon.tsx';
import type { EngineerGroup, PlannerTab, SiteTab, WorkspaceTab } from '../types.ts';
import shellCss from './engineerShell.module.css';
import { engineerText, engineerStrings as es } from './engineerStrings.ts';
import { MobileBottomBar, type SiteNavItem } from './MobileSiteBar.tsx';
import type { ProjectMenuTools } from './SiteModeBar.tsx';
import { moveTab } from './SitePage.tsx';
import { type BiText, pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

const SITE_TABS: {
  id: Exclude<SiteTab, 'site-drawings' | 'model-3d'>;
  text: BiText;
  icon: string;
}[] = [
  { id: 'today', text: s.tabToday, icon: 'calendar' },
  { id: 'work', text: s.tabWork, icon: 'route' },
  { id: 'labour', text: s.tabLabour, icon: 'users' },
  { id: 'materials', text: s.tabMaterials, icon: 'package' },
  { id: 'money', text: s.tabMoney, icon: 'coins' },
];

const EXTRA_SITE_TAB = {
  id: 'site-drawings' as const,
  text: s.tabSiteDrawings,
  icon: 'file-text',
};

const MODEL_3D_TAB = {
  id: 'model-3d' as const,
  text: s.tab3dModel,
  icon: 'box',
};

const ENGINEERING_TABS: {
  id: PlannerTab;
  text: BiText;
  mobileText: BiText;
  icon: string;
}[] = [
  { id: 'setup', text: es.tabSetup, mobileText: es.mobileProject, icon: 'settings' },
  { id: 'drawings', text: es.tabDrawings, mobileText: es.mobileDrawings, icon: 'file-text' },
  {
    id: 'concrete-rebar',
    text: es.tabConcreteRebar,
    mobileText: es.mobileMembers,
    icon: 'table-2',
  },
  { id: 'bbs', text: es.tabBbs, mobileText: es.mobileBbs, icon: 'layers' },
  {
    id: 'revisions',
    text: es.tabRevisions,
    mobileText: es.mobileRevisionsShort,
    icon: 'chart-column',
  },
];

export function groupForTab(tab: WorkspaceTab): EngineerGroup {
  if (
    tab === 'setup' ||
    tab === 'drawings' ||
    tab === 'concrete-rebar' ||
    tab === 'bbs' ||
    tab === 'revisions'
  ) {
    return 'engineering';
  }
  return 'site';
}

/** An owner has one drawings tab, so every engineering page opened from elsewhere belongs to it. */
export function shownTab(role: SiteRole, tab: WorkspaceTab): WorkspaceTab {
  return role === 'owner' && groupForTab(tab) === 'engineering' ? 'site-drawings' : tab;
}

interface SiteNavigationProps {
  role: SiteRole;
  activeTab: WorkspaceTab;
  lang: SiteLanguage;
  menuTools?: ProjectMenuTools;
  onSwitchRole?: (role: SiteRole) => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  placement?: 'top' | 'bottom' | 'both';
}

function buildNavItems(role: SiteRole, group: EngineerGroup, lang: SiteLanguage) {
  const siteDesktop: SiteNavItem[] = SITE_TABS.map((item) => ({
    id: item.id,
    label: pickText(item.text, lang),
    icon: item.icon,
  }));
  const engDesktop: SiteNavItem[] = ENGINEERING_TABS.map((item) => ({
    id: item.id,
    label: engineerText(item.text, lang),
    icon: item.icon,
  }));
  const ownerExtra: SiteNavItem = {
    id: EXTRA_SITE_TAB.id,
    label: pickText(EXTRA_SITE_TAB.text, lang),
    icon: EXTRA_SITE_TAB.icon,
  };
  const modelTab: SiteNavItem = {
    id: MODEL_3D_TAB.id,
    label: pickText(MODEL_3D_TAB.text, lang),
    icon: MODEL_3D_TAB.icon,
  };

  if (role === 'owner') {
    return {
      desktopTabs: [...siteDesktop, modelTab, ownerExtra],
      mobilePrimary: siteDesktop,
      overflowItems: [modelTab, ownerExtra],
    };
  }
  if (group === 'engineering') {
    const mobilePrimary: SiteNavItem[] = ENGINEERING_TABS.slice(0, 4).map((item) => ({
      id: item.id,
      label: engineerText(item.mobileText, lang),
      icon: item.icon,
    }));
    const revTab = engDesktop[4];
    return {
      desktopTabs: engDesktop,
      mobilePrimary,
      overflowItems: [revTab, modelTab, ...siteDesktop],
    };
  }
  return {
    desktopTabs: [...siteDesktop, modelTab],
    mobilePrimary: siteDesktop,
    overflowItems: [modelTab, ...engDesktop],
  };
}

function GroupSwitchBar({
  group,
  lang,
  onSelectGroup,
}: {
  group: EngineerGroup;
  lang: SiteLanguage;
  onSelectGroup: (next: EngineerGroup) => void;
}) {
  return (
    <div class={shellCss.groupBarRow}>
      <fieldset class={shellCss.groupSwitch}>
        <legend class={shellCss.srOnly}>{engineerText(es.groupSwitchLabel, lang)}</legend>
        <button
          type="button"
          class={shellCss.groupBtn}
          aria-pressed={group === 'engineering'}
          onClick={() => onSelectGroup('engineering')}
        >
          <Icon name="hard-hat" />
          <span>{engineerText(es.groupEngineering, lang)}</span>
        </button>
        <button
          type="button"
          class={shellCss.groupBtn}
          aria-pressed={group === 'site'}
          onClick={() => onSelectGroup('site')}
        >
          <Icon name="calendar" />
          <span>{engineerText(es.groupSite, lang)}</span>
        </button>
      </fieldset>
    </div>
  );
}

function DesktopSegmentedTabs({
  lang,
  activeTab,
  tabs,
  onSelect,
}: {
  lang: SiteLanguage;
  activeTab: WorkspaceTab;
  tabs: SiteNavItem[];
  onSelect: (tab: WorkspaceTab) => void;
}) {
  return (
    <nav class={`${shellCss.desktopSegmentedNav} no-print`} aria-label={pickText(s.navLabel, lang)}>
      <div
        class={shellCss.desktopSegmentedList}
        role="tablist"
        onKeyDown={moveTab}
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            class={shellCss.desktopSegmentedTab}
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

export function SiteNavigation({
  role,
  activeTab: openTab,
  lang,
  menuTools,
  onSwitchRole,
  onSelectTab,
  placement = 'both',
}: SiteNavigationProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const activeTab = shownTab(role, openTab);
  const group: EngineerGroup = role === 'owner' ? 'site' : groupForTab(activeTab);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moreOpen]);

  const { desktopTabs, mobilePrimary, overflowItems } = buildNavItems(role, group, lang);
  const select = (tab: WorkspaceTab) => {
    setMoreOpen(false);
    onSelectTab(tab);
  };
  const selectGroup = (next: EngineerGroup) => {
    if (next === group) return;
    setMoreOpen(false);
    onSelectTab(next === 'engineering' ? 'setup' : 'today');
  };

  return (
    <>
      {placement !== 'bottom' && (
        <div class={`${shellCss.engNavShell} no-print`}>
          {role === 'engineer' && (
            <GroupSwitchBar group={group} lang={lang} onSelectGroup={selectGroup} />
          )}
          <DesktopSegmentedTabs
            lang={lang}
            activeTab={activeTab}
            tabs={desktopTabs}
            onSelect={select}
          />
        </div>
      )}
      {placement !== 'top' && (
        <MobileBottomBar
          lang={lang}
          activeTab={activeTab}
          moreOpen={moreOpen}
          primaryItems={mobilePrimary}
          overflowItems={overflowItems}
          menuTools={menuTools}
          role={role}
          onSwitchRole={onSwitchRole}
          onToggleMore={() => setMoreOpen((open) => !open)}
          onCloseMore={() => setMoreOpen(false)}
          onSelect={select}
        />
      )}
    </>
  );
}
