import type { ConstructionProject } from '@mangotools/runtime';
import { memberNotes } from './barReview.ts';
import { PrintBbsSchedule } from './PrintBbsSchedule.tsx';
import css from './printReport.module.css';
import { printProvenance } from './printReport.ts';
import { currentRevision } from './projectModel.ts';
import { QuantityReport } from './QuantityReport.tsx';
import { formatPlannerDate } from './quantityFormat.ts';
import { cuttingMethodName } from './reportLabels.ts';
import { reportStrings as t } from './reportStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export function PrintQuantityReport({
  project,
  lang = 'en',
}: {
  project: ConstructionProject | null;
  lang?: SiteLanguage;
}) {
  const revision = currentRevision(project);
  if (!project || !revision) return null;
  if (!revision.calculationOutput)
    return (
      <section class={css.paper} data-construction-report="" aria-hidden="true">
        <h2>
          {project.name} · {t.revision} {revision.revisionNumber}
        </h2>
        <p>{t.noCalculationInRevision}</p>
      </section>
    );
  return (
    <section class={css.paper} data-construction-report="" aria-hidden="true">
      <PrintRevisionHeader project={project} />
      <p>{t.review}</p>
      <QuantityReport
        output={revision.calculationOutput}
        lang={lang}
        includeSchedule={false}
        precise
      />
      {revision.members.map((m) => (
        <p key={m.id}>
          <strong>{m.label}</strong> · {memberNotes(project, revision, m.id, lang)}
        </p>
      ))}
      <PrintBbsSchedule output={revision.calculationOutput} />
      <footer class={css.signatures}>
        {[t.prepared, t.checked, t.approved].map((label) => (
          <div key={label}>
            <strong>{label}</strong>
            <div class={css.signatureLine} />
            <span>{t.signature}</span>
          </div>
        ))}
      </footer>
    </section>
  );
}

function PrintRevisionHeader({ project }: { project: ConstructionProject }) {
  const revision = currentRevision(project);
  if (!revision?.calculationOutput) return null;
  const methods = [
    ...new Set(
      revision.calculationOutput.bbsItems.map((item) => cuttingMethodName(item.cuttingMethodLabel)),
    ),
  ];
  return (
    <header>
      <h2>
        {project.name} · {t.revision} {revision.revisionNumber}
      </h2>
      <p>{formatPlannerDate(revision.createdAt)}</p>
      {project.overview?.location && (
        <p>
          {t.location}: {project.overview.location}
        </p>
      )}
      <p>
        {t.standards}:{' '}
        {[project.overview?.concreteStandard, project.overview?.rebarStandard]
          .filter(Boolean)
          .join(', ')}
      </p>
      <p>
        {t.method}: {methods.join('; ')}
      </p>
      {printProvenance(revision).map(([label, value]) => (
        <p key={label}>
          {label}: {value}
        </p>
      ))}
    </header>
  );
}
