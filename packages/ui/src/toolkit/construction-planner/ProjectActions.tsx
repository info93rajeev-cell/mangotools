import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

export function ProjectActions({
  planner: p,
}: {
  planner: ReturnType<typeof useConstructionPlanner>;
}) {
  return (
    <section class="no-print" aria-label={t.openProject}>
      <button
        type="button"
        disabled={!p.isStorageAvailable || p.isProjectChanging}
        onClick={p.createProject}
      >
        {t.newProject}
      </button>
      <label>
        {t.openProject}
        <select
          disabled={p.isProjectChanging}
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
      <p role="status">
        {p.isProjectChanging
          ? t.openingProject
          : p.saveStatus === 'saving'
            ? t.autoSaveSaving
            : p.saveStatus === 'saved'
              ? t.autoSaveSaved
              : t.autoSaveError}
      </p>
      {!p.project && <p>{t.emptyNotice}</p>}
      {p.sheets.some((sheet) => sheet.status === 'Pending') && <p>{t.metadataNotice}</p>}
      {p.project?.id.startsWith('sample-') && <p>{t.sampleNotice}</p>}
      {p.error && (
        <div role="alert">
          <p>{p.error}</p>
          <p>{t.saveFailure}</p>
          {p.project && (
            <button type="button" onClick={() => void p.selectProject(p.project?.id ?? '')}>
              {t.reloadSaved}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
