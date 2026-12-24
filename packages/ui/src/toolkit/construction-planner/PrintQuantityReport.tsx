import type { ConstructionProject } from '@mangotools/runtime';
import { memberNotes } from './barReview.ts';
import { PrintBbsSchedule } from './PrintBbsSchedule.tsx';
import css from './printReport.module.css';
import { printProvenance } from './printReport.ts';
import { currentRevision } from './projectModel.ts';
import { QuantityReport } from './QuantityReport.tsx';
import { formatPlannerDate } from './quantityFormat.ts';
import { cuttingMethodName } from './reportLabels.ts';
import { reportStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export function PrintQuantityReport({
  project,
  revisionNumber,
  lang = 'en',
}: {
  project: ConstructionProject | null;
  revisionNumber?: number;
  lang?: SiteLanguage;
}) {
  const revision =
    (revisionNumber !== undefined
      ? project?.revisions.find((r) => r.revisionNumber === revisionNumber)
      : undefined) ?? currentRevision(project);
  if (!project || !revision) return null;
  const isOld = revision.revisionNumber !== project.currentRevisionNumber;
  const oldLine = isOld
    ? lang === 'hi'
      ? `पुराना संस्करण ${revision.revisionNumber}। मौजूदा संस्करण ${project.currentRevisionNumber} है।`
      : `OLD REVISION ${revision.revisionNumber}. Current is ${project.currentRevisionNumber}.`
    : '';
  if (!revision.calculationOutput)
    return (
      <section class={css.paper} data-construction-report="" aria-hidden="true">
        <h2>
          {project.name} · {reportStr('revision', lang)} {revision.revisionNumber}
        </h2>
        {oldLine && (
          <p>
            <strong>{oldLine}</strong>
          </p>
        )}
        <p>{reportStr('noCalculationInRevision', lang)}</p>
      </section>
    );
  return (
    <section class={`${css.paper} ${css.bbsPage}`} data-construction-report="" aria-hidden="true">
      <PrintRevisionHeader project={project} revisionNumber={revision.revisionNumber} lang={lang} />
      {oldLine && (
        <p>
          <strong>{oldLine}</strong>
        </p>
      )}
      <p>{reportStr('review', lang)}</p>
      <QuantityReport
        project={project}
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
      <PrintBbsSchedule
        project={project}
        revision={revision}
        output={revision.calculationOutput}
        lang={lang}
      />
      <footer class={css.signatures}>
        {(['prepared', 'checked', 'approved'] as const).map((key) => (
          <div key={key}>
            <strong>{reportStr(key, lang)}</strong>
            <div class={css.signatureLine} />
            <span>{reportStr('signature', lang)}</span>
          </div>
        ))}
      </footer>
    </section>
  );
}

function PrintRevisionHeader({
  project,
  revisionNumber,
  lang,
}: {
  project: ConstructionProject;
  revisionNumber?: number;
  lang: SiteLanguage;
}) {
  const revision =
    (revisionNumber !== undefined
      ? project.revisions.find((r) => r.revisionNumber === revisionNumber)
      : undefined) ?? currentRevision(project);
  if (!revision?.calculationOutput) return null;
  const methods = [
    ...new Set(
      revision.calculationOutput.bbsItems.map((item) => cuttingMethodName(item.cuttingMethodLabel)),
    ),
  ];
  return (
    <header>
      <h2>
        {project.name} · {reportStr('revision', lang)} {revision.revisionNumber}
      </h2>
      <p>{formatPlannerDate(revision.createdAt, true, lang)}</p>
      {project.overview?.location && (
        <p>
          {reportStr('location', lang)}: {project.overview.location}
        </p>
      )}
      <p>
        {reportStr('standards', lang)}:{' '}
        {[project.overview?.concreteStandard, project.overview?.rebarStandard]
          .filter(Boolean)
          .join(', ')}
      </p>
      <p>
        {reportStr('method', lang)}: {methods.join('; ')}
      </p>
      {printProvenance(revision, lang).map(([label, value]) => (
        <p key={label}>
          {label}: {value}
        </p>
      ))}
    </header>
  );
}
