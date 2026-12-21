import { Button } from '../../primitives/Button.tsx';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import css from './plannerControls.module.css';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

type Planner = ReturnType<typeof useConstructionPlanner>;

export function ProjectActions({
  planner: p,
  showEmptyCard = true,
}: {
  planner: Planner;
  showEmptyCard?: boolean;
}) {
  return (
    <section class={`${css.panel} no-print`} aria-label={t.openProject}>
      {!p.project && showEmptyCard && (
        <div class={css.empty}>
          <h2>{t.emptyTitle}</h2>
          <p>{t.disabledSetup}</p>
          <div class={css.actions}>
            <Button
              variant="primary"
              disabled={!p.isStorageAvailable || p.isProjectChanging}
              onClick={p.createProject}
            >
              {t.createProject}
            </Button>
            <Button onClick={() => p.setIsExportModalOpen(true)}>{t.openBackup}</Button>
          </div>
        </div>
      )}
      <ProjectSelectors planner={p} />
      {p.project && (
        <p role="status">
          {p.isProjectChanging
            ? t.openingProject
            : p.saveStatus === 'saving'
              ? t.autoSaveSaving
              : p.saveStatus === 'saved'
                ? t.autoSaveSaved
                : t.autoSaveError}
        </p>
      )}
      {p.sheets.some((sheet) => sheet.status === 'Pending') && <p>{t.metadataNotice}</p>}
      {p.project?.id.startsWith('sample-') && <p>{t.sampleNotice}</p>}
      {p.error && (
        <div role="alert">
          <p>{p.error}</p>
          <p>{t.saveFailure}</p>
          {p.project && (
            <Button onClick={() => void p.selectProject(p.project?.id ?? '')}>
              {t.reloadSaved}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
function ProjectSelectors({ planner: p }: { planner: Planner }) {
  return (
    <div class={css.actions}>
      <Button disabled={!p.isStorageAvailable || p.isProjectChanging} onClick={p.createProject}>
        {t.newProject}
      </Button>
      <label>
        {t.openProject}
        <select
          disabled={p.isProjectChanging || !p.projects.length}
          value={p.project?.id ?? ''}
          onChange={(e) => void p.selectProject(e.currentTarget.value)}
        >
          <option value="" disabled>
            {t.chooseProject}
          </option>
          {p.projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
