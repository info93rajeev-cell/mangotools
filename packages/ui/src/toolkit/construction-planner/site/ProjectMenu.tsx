import type { SiteRole } from '@mangotools/runtime';
import { useEffect, useRef } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { tourStrings } from '../tour/tourStrings.ts';
import type { WorkspaceTab } from '../types.ts';
import { useBackLayer } from '../useBackLayer.ts';
import { engineerText, engineerStrings as es } from './engineerStrings.ts';
import menuCss from './projectMenu.module.css';
import { projectStrings as pt } from './projectStrings.ts';
import type { ProjectMenuTools } from './SiteModeBar.tsx';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

/** Closes the menu on Escape, on a press outside it, on another tab and with the back button. */
export function useMenuDismiss(open: boolean, activeTab: WorkspaceTab, onClose: () => void) {
  const anchor = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useBackLayer(open, onClose);
  const shownTab = useRef(activeTab);
  useEffect(() => {
    if (shownTab.current !== activeTab) close.current();
    shownTab.current = activeTab;
  }, [activeTab]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !anchor.current?.contains(event.target)) close.current();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close.current();
      anchor.current?.querySelector<HTMLElement>('[aria-controls="planner-actions-menu"]')?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return anchor;
}

export function ProjectMenu({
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
    <div id="planner-actions-menu" class={menuCss.popover}>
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
        {tools.isSample && (
          <Button
            variant="secondary"
            disabled={busy}
            icon="refresh-cw"
            onClick={() => run(tools.onResetSample)}
          >
            {pt.resetSample[lang]}
          </Button>
        )}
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
        {tools.hasProject && (
          <Button
            variant="secondary"
            disabled={busy}
            icon="trash-2"
            onClick={() => run(tools.onDeleteProject)}
          >
            {pt.deleteProject[lang]}
          </Button>
        )}
      </div>
    </div>
  );
}
