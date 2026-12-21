import type { SiteRole } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { SiteLangSwitch } from './SiteLangSwitch.tsx';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

export interface OwnerMenuTools {
  projectId: string;
  projectName: string;
  projects: Array<{ id: string; name: string }>;
  saveStatus: 'saved' | 'saving' | 'error' | 'unavailable';
  onSelectProject: (id: string) => void;
  onNewProject: () => void;
  onEditPlan: () => void;
  onLoadSample: () => void;
  onPrint: () => void;
  onOpenBackup: () => void;
}

interface SiteModeBarProps {
  role: SiteRole;
  lang: SiteLanguage;
  busy: boolean;
  ownerTools?: OwnerMenuTools;
  onChangeLang: (lang: SiteLanguage) => void;
  onSwitchRole: (role: SiteRole) => void;
}

function ownerSaveLabel(status: OwnerMenuTools['saveStatus'], lang: SiteLanguage): string {
  if (status === 'saving') return lang === 'hi' ? 'सेव हो रहा…' : 'Saving…';
  if (status === 'error' || status === 'unavailable') {
    return lang === 'hi' ? 'ध्यान दें' : 'Check save';
  }
  return pickText(s.savedShort, lang);
}

function OwnerMenuDrawer({
  lang,
  busy,
  ownerTools,
  onSwitchToEngineer,
  onClose,
}: {
  lang: SiteLanguage;
  busy: boolean;
  ownerTools: OwnerMenuTools;
  onSwitchToEngineer: () => void;
  onClose: () => void;
}) {
  const run = (fn: () => void) => {
    onClose();
    fn();
  };
  return (
    <div id="owner-actions-menu" class={css.ownerMenuDrawer}>
      <label class={css.ownerSelectLabel}>
        <span>{pickText(s.switchProjectLabel, lang)}</span>
        <select
          class={css.ownerSelect}
          disabled={busy || ownerTools.projects.length === 0}
          value={ownerTools.projectId}
          onChange={(e) => {
            onClose();
            ownerTools.onSelectProject(e.currentTarget.value);
          }}
        >
          {ownerTools.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <div class={css.ownerMenuGrid}>
        <Button
          variant="secondary"
          disabled={busy}
          icon="plus"
          onClick={() => run(ownerTools.onNewProject)}
        >
          {pickText(s.newProjectLabel, lang)}
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          icon="sliders-horizontal"
          onClick={() => run(ownerTools.onEditPlan)}
        >
          {pickText(s.editPlanLabel, lang)}
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          icon="folder-open"
          onClick={() => run(ownerTools.onLoadSample)}
        >
          {pickText(s.sampleProjectLabel, lang)}
        </Button>
        <Button variant="secondary" icon="printer" onClick={() => run(ownerTools.onPrint)}>
          {pickText(s.printLabel, lang)}
        </Button>
        <Button variant="secondary" icon="download" onClick={() => run(ownerTools.onOpenBackup)}>
          {pickText(s.backupLabel, lang)}
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          icon="hard-hat"
          onClick={() => run(onSwitchToEngineer)}
        >
          {pickText(s.switchToEngineer, lang)}
        </Button>
      </div>
    </div>
  );
}

export function OwnerSheetActions({
  lang,
  ownerTools,
  onSwitchRole,
  onClose,
}: {
  lang: SiteLanguage;
  ownerTools: OwnerMenuTools;
  onSwitchRole?: (role: SiteRole) => void;
  onClose: () => void;
}) {
  const act = (fn: () => void) => {
    onClose();
    fn();
  };
  return (
    <div class={css.ownerSheetActions}>
      <button type="button" class={css.moreSheetItem} onClick={() => act(ownerTools.onPrint)}>
        <Icon name="printer" />
        <span>{pickText(s.printLabel, lang)}</span>
      </button>
      <button type="button" class={css.moreSheetItem} onClick={() => act(ownerTools.onOpenBackup)}>
        <Icon name="download" />
        <span>{pickText(s.backupLabel, lang)}</span>
      </button>
      <button type="button" class={css.moreSheetItem} onClick={() => act(ownerTools.onEditPlan)}>
        <Icon name="sliders-horizontal" />
        <span>{pickText(s.editPlanLabel, lang)}</span>
      </button>
      {onSwitchRole && (
        <button
          type="button"
          class={css.moreSheetItem}
          onClick={() => act(() => onSwitchRole('engineer'))}
        >
          <Icon name="hard-hat" />
          <span>{pickText(s.switchToEngineer, lang)}</span>
        </button>
      )}
    </div>
  );
}

export function SiteModeBar({
  role,
  lang,
  busy,
  ownerTools,
  onChangeLang,
  onSwitchRole,
}: SiteModeBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  if (role === 'owner' && ownerTools) {
    return (
      <div class={`${css.ownerBar} no-print`}>
        <div class={css.ownerBarTop}>
          <div class={css.ownerProjectInfo}>
            <span class={css.ownerProjectName}>{ownerTools.projectName}</span>
            <span class={css.savePill} role="status">
              {ownerSaveLabel(ownerTools.saveStatus, lang)}
            </span>
          </div>
          <div class={css.ownerBarControls}>
            <Button
              variant="secondary"
              class={css.langSingleBtn}
              title={pickText(s.langToggleLabel, lang)}
              onClick={() => onChangeLang(lang === 'hi' ? 'en' : 'hi')}
            >
              {lang === 'hi' ? s.langEnglish.en : s.langHindi.hi}
            </Button>
            <Button
              variant="secondary"
              icon={menuOpen ? 'x' : 'ellipsis'}
              class={css.ownerMenuBtn}
              aria-expanded={menuOpen}
              aria-controls="owner-actions-menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {pickText(s.menuBtn, lang)}
            </Button>
          </div>
        </div>
        {menuOpen && (
          <OwnerMenuDrawer
            lang={lang}
            busy={busy}
            ownerTools={ownerTools}
            onSwitchToEngineer={() => onSwitchRole('engineer')}
            onClose={() => setMenuOpen(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div class={`${css.modeBar} no-print`}>
      <div class={css.modeCluster}>
        <span class={css.modeBadge}>
          <Icon name="hard-hat" />
          <span>{pickText(s.engineerBadge, lang)}</span>
        </span>
        <Button
          variant="secondary"
          disabled={busy}
          icon="users"
          onClick={() => onSwitchRole('owner')}
        >
          {pickText(s.switchToOwner, lang)}
        </Button>
      </div>
      <SiteLangSwitch lang={lang} onChange={onChangeLang} />
    </div>
  );
}
