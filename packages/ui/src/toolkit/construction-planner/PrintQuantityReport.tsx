import type { ConstructionProject } from '@mangotools/runtime';
import { currentRevision } from './projectModel.ts';
import { QuantityReport } from './QuantityReport.tsx';
import { formatPlannerDate } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { reportStrings as t } from './reportStrings.ts';
export function PrintQuantityReport({ project }: { project: ConstructionProject | null }) {
  const revision = currentRevision(project);
  if (!project || !revision?.calculationOutput) return null;
  return (
    <section class={styles.print} aria-hidden="true">
      <h2>
        {project.name} · {t.revision} {revision.revisionNumber}
      </h2>
      <p>{formatPlannerDate(revision.createdAt)}</p>
      <p>{t.review}</p>
      <QuantityReport output={revision.calculationOutput} />
    </section>
  );
}
