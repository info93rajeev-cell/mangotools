import type { ConstructionProject } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { downloadBbs } from './bbsReport.ts';
import { QuantityReport } from './QuantityReport.tsx';
import { formatPlannerDate } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { reportStrings as t } from './reportStrings.ts';

export function BbsPanel({ project }: { project: ConstructionProject | null }) {
  const [selected, setSelected] = useState(project?.currentRevisionNumber ?? 1);
  const revision = project?.revisions.find((r) => r.revisionNumber === selected);
  return (
    <section class={`${styles.panel} no-print`} aria-label={t.bbs}>
      <h2>{t.bbs}</h2>
      <p>{t.review}</p>
      <label>
        {t.revision}
        <select value={selected} onChange={(e) => setSelected(Number(e.currentTarget.value))}>
          {project?.revisions.map((r) => (
            <option key={r.revisionNumber} value={r.revisionNumber}>
              {r.revisionNumber} · {formatPlannerDate(r.createdAt)}
            </option>
          ))}
        </select>
      </label>
      <p>{t.snapshot}</p>
      {!revision?.calculationOutput ? (
        <p>{t.empty}</p>
      ) : (
        <>
          <button type="button" onClick={() => project && downloadBbs(project, selected)}>
            {t.csv}
          </button>
          <QuantityReport output={revision.calculationOutput} />
        </>
      )}
    </section>
  );
}
