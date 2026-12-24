import type { SiteRole } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { backupModalStrings as bs } from '../backupStrings.ts';
import type { WorkspaceTab } from '../types.ts';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import shellCss from './engineerShell.module.css';
import { OwnerSheetActions, type ProjectMenuTools } from './SiteModeBar.tsx';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

export interface SiteNavItem {
  id: WorkspaceTab;
  label: string;
  icon: string;
}

export function MobileBottomBar({
  lang,
  activeTab,
  moreOpen,
  primaryItems,
  overflowItems,
  menuTools,
  role,
  onSwitchRole,
  onToggleMore,
  onCloseMore,
  onSelect,
}: {
  lang: SiteLanguage;
  activeTab: WorkspaceTab;
  moreOpen: boolean;
  primaryItems: SiteNavItem[];
  overflowItems: SiteNavItem[];
  menuTools?: ProjectMenuTools;
  role: SiteRole;
  onSwitchRole?: (role: SiteRole) => void;
  onToggleMore: () => void;
  onCloseMore: () => void;
  onSelect: (tab: WorkspaceTab) => void;
}) {
  const isMoreActive = overflowItems.some((item) => item.id === activeTab);
  const fiveCols = primaryItems.length === 4;
  return (
    <div class={`${css.mobileNavWrap} no-print`}>
      {moreOpen && (
        <MoreOverflowSheet
          lang={lang}
          activeTab={activeTab}
          items={overflowItems}
          ownerTools={role === 'owner' ? menuTools : undefined}
          onSwitchRole={role === 'owner' ? onSwitchRole : undefined}
          onClose={onCloseMore}
          onSelect={onSelect}
        />
      )}
      <nav
        class={`${css.mobileBottomBar} ${fiveCols ? shellCss.mobileBottomBarFive : ''}`}
        aria-label={pickText(s.navLabel, lang)}
      >
        {primaryItems.map((tab) => {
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
              <span>{tab.label}</span>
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
  ownerTools?: ProjectMenuTools;
  onSwitchRole?: (role: SiteRole) => void;
  onClose: () => void;
  onSelect: (tab: WorkspaceTab) => void;
}) {
  const sheet = usePlannerDialog(true, onClose);
  return (
    <>
      <button
        type="button"
        class={css.moreSheetBackdrop}
        aria-label={bs.close[lang]}
        onClick={onClose}
      />
      <div
        ref={sheet}
        id="site-more-sheet"
        class={css.moreSheet}
        role="dialog"
        aria-label={pickText(s.moreMenuTitle, lang)}
      >
        <div class={css.moreSheetHeader}>
          <h3>{pickText(s.moreMenuTitle, lang)}</h3>
          <Button variant="ghost" icon="x" onClick={onClose}>
            {bs.close[lang]}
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
