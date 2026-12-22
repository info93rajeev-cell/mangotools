import type { ConstructionProject, SiteRole } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { tourStrings } from '../tour/tourStrings.ts';
import shellCss from './engineerShell.module.css';
import { engineerText, engineerStrings as es } from './engineerStrings.ts';
import { SiteLangSwitch } from './SiteLangSwitch.tsx';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { storeyCode } from './stageBuilder.ts';

export interface ProjectMenuTools {
  hasProject: boolean;
  projectId: string;
  projectName: string;
  isSample: boolean;
  floorLabel: string;
  projects: Array<{ id: string; name: string }>;
  saveStatus: 'saved' | 'saving' | 'error' | 'unavailable';
  changing: boolean;
  onSelectProject: (id: string) => void;
  onNewProject: () => void;
  onEditPlan: () => void;
  onLoadSample: () => void;
  onPrint: () => void;
  onOpenBackup: () => void;
  onShowTour: () => void;
}

export type OwnerMenuTools = ProjectMenuTools;

interface SiteModeBarProps {
  role: SiteRole;
  lang: SiteLanguage;
  busy: boolean;
  tools: ProjectMenuTools;
  onChangeLang: (lang: SiteLanguage) => void;
  onSwitchRole: (role: SiteRole) => void;
}

export function deriveFloorBadge(project: ConstructionProject | null, lang: SiteLanguage): string {
  const storeys = project?.site?.plan?.storeys;
  if (storeys && storeys >= 1) {
    const code = storeyCode(storeys);
    return lang === 'hi'
      ? `${code} · ${storeys} ${es.floorsWord.hi}`
      : `${code} · ${storeys} ${es.floorsWord.en}`;
  }
  const overviewFloors = project?.overview?.floors?.trim();
  if (overviewFloors) return overviewFloors;
  return engineerText(es.floorsUnset, lang);
}

function savePillLabel(
  status: ProjectMenuTools['saveStatus'],
  changing: boolean,
  lang: SiteLanguage,
): string {
  if (changing || status === 'saving') return engineerText(es.savingStatus, lang);
  if (status === 'error' || status === 'unavailable') return engineerText(es.errorStatus, lang);
  return engineerText(es.allSavedStatus, lang);
}

function ProjectMenuDrawer({
  role,
  lang,
  busy,
  tools,
  onClose,
}: {
  role: SiteRole;
  lang: SiteLanguage;
  busy: boolean;
  tools: ProjectMenuTools;
  onClose: () => void;
}) {
  const run = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <div id="planner-actions-menu" class={css.ownerMenuDrawer}>
      {tools.projects.length > 0 && (
        <label class={css.ownerSelectLabel}>
          <span>{pickText(s.switchProjectLabel, lang)}</span>
          <select
            class={css.ownerSelect}
            disabled={busy}
            value={tools.projectId}
            onChange={(e) => {
              onClose();
              tools.onSelectProject(e.currentTarget.value);
            }}
          >
            {!tools.hasProject && (
              <option value="" disabled>
                {lang === 'hi' ? 'सहेजा प्रोजेक्ट चुनें' : 'Select saved project'}
              </option>
            )}
            {tools.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div class={css.ownerMenuGrid}>
        <Button
          variant="secondary"
          disabled={busy}
          icon="plus"
          onClick={() => run(tools.onNewProject)}
        >
          {pickText(s.newProjectLabel, lang)}
        </Button>
        {tools.hasProject && (
          <Button
            variant="secondary"
            disabled={busy}
            icon="sliders-horizontal"
            onClick={() => run(tools.onEditPlan)}
          >
            {role === 'owner'
              ? pickText(s.editPlanLabel, lang)
              : engineerText(es.editSitePlanMenu, lang)}
          </Button>
        )}
        <Button
          variant="secondary"
          disabled={busy}
          icon="folder-open"
          onClick={() => run(tools.onLoadSample)}
        >
          {pickText(s.sampleProjectLabel, lang)}
        </Button>
        <Button
          variant="secondary"
          disabled={!tools.hasProject || busy}
          icon="printer"
          onClick={() => run(tools.onPrint)}
        >
          {pickText(s.printLabel, lang)}
        </Button>
        <Button variant="secondary" icon="download" onClick={() => run(tools.onOpenBackup)}>
          {pickText(s.backupLabel, lang)}
        </Button>
        <Button variant="secondary" icon="circle-help" onClick={() => run(tools.onShowTour)}>
          {pickText(tourStrings.menu, lang)}
        </Button>
      </div>
    </div>
  );
}

function RoleSwitchPills({
  role,
  lang,
  busy,
  onSwitchRole,
}: {
  role: SiteRole;
  lang: SiteLanguage;
  busy: boolean;
  onSwitchRole: (role: SiteRole) => void;
}) {
  return (
    <fieldset class={shellCss.roleSwitch}>
      <legend class={shellCss.srOnly}>{engineerText(es.roleSwitchLabel, lang)}</legend>
      <button
        type="button"
        class={shellCss.roleOption}
        disabled={busy}
        aria-pressed={role === 'owner'}
        aria-label={pickText(s.switchToOwner, lang)}
        onClick={() => onSwitchRole('owner')}
      >
        <Icon name="users" />
        <span>{engineerText(es.ownerShort, lang)}</span>
      </button>
      <button
        type="button"
        class={shellCss.roleOption}
        disabled={busy}
        aria-pressed={role === 'engineer'}
        aria-label={pickText(s.switchToEngineer, lang)}
        onClick={() => onSwitchRole('engineer')}
      >
        <Icon name="hard-hat" />
        <span>{engineerText(es.engineerShort, lang)}</span>
      </button>
    </fieldset>
  );
}

export function OwnerSheetActions({
  lang,
  ownerTools,
  onSwitchRole,
  onClose,
}: {
  lang: SiteLanguage;
  ownerTools: ProjectMenuTools;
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
      <button type="button" class={css.moreSheetItem} onClick={() => act(ownerTools.onShowTour)}>
        <Icon name="circle-help" />
        <span>{pickText(tourStrings.menu, lang)}</span>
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
  tools,
  onChangeLang,
  onSwitchRole,
}: SiteModeBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const saveFailed = tools.saveStatus === 'error' || tools.saveStatus === 'unavailable';

  return (
    <section
      class={`${shellCss.topBar} no-print`}
      aria-label={engineerText(es.projectMenuTitle, lang)}
    >
      <div class={shellCss.topBarMain}>
        <div class={shellCss.projectCluster}>
          {tools.hasProject ? (
            <>
              <span class={shellCss.projectName}>{tools.projectName}</span>
              {tools.isSample && (
                <span class={shellCss.samplePill}>{engineerText(es.samplePill, lang)}</span>
              )}
              <span class={shellCss.floorPill}>{tools.floorLabel}</span>
              <span
                class={`${shellCss.savePill} ${saveFailed ? shellCss.savePillWarn : ''}`}
                role="status"
              >
                {savePillLabel(tools.saveStatus, tools.changing, lang)}
              </span>
            </>
          ) : (
            <>
              <span class={shellCss.projectName}>{engineerText(es.startBarTitle, lang)}</span>
              <span class={shellCss.floorPill}>
                <Icon name="lock" />
                <span>{engineerText(es.localSaveShort, lang)}</span>
              </span>
            </>
          )}
        </div>
        <div class={shellCss.controlsCluster}>
          {tools.hasProject && (
            <RoleSwitchPills role={role} lang={lang} busy={busy} onSwitchRole={onSwitchRole} />
          )}
          <SiteLangSwitch compact lang={lang} onChange={onChangeLang} />
          <Button
            variant="secondary"
            icon={menuOpen ? 'x' : 'ellipsis'}
            class={shellCss.compactBtn}
            aria-expanded={menuOpen}
            aria-controls="planner-actions-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {pickText(s.menuBtn, lang)}
          </Button>
        </div>
      </div>
      {menuOpen && (
        <ProjectMenuDrawer
          role={role}
          lang={lang}
          busy={busy}
          tools={tools}
          onClose={() => setMenuOpen(false)}
        />
      )}
    </section>
  );
}
