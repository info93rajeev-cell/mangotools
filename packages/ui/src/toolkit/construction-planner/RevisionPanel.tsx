import {
  type ConstructionProject,
  diffProjectRevisions,
  type RevisionDiff,
} from '@mangotools/runtime';
import { useMemo, useState } from 'preact/hooks';
import controls from './plannerControls.module.css';
import { PROVENANCE_COLUMNS, revisionProvenanceValues } from './printReport.ts';
import { QuantityValue } from './QuantityValue.tsx';
import { formatPlannerDate } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { memberInputLabel } from './reportLabels.ts';
import { reportStrings as t } from './reportStrings.ts';

export function RevisionPanel({ project }: { project: ConstructionProject | null }) {
  const revisions = project?.revisions ?? [];
  const [from, setFrom] = useState(revisions.at(-2)?.revisionNumber ?? 1);
  const [to, setTo] = useState(project?.currentRevisionNumber ?? 1);
  const comparison = useMemo(() => {
    const old = revisions.find((r) => r.revisionNumber === from);
    const next = revisions.find((r) => r.revisionNumber === to);
    if (!old || !next) return null;
    try {
      return diffProjectRevisions(old.members, next.members, {
        oldOutput: old.calculationOutput,
        newOutput: next.calculationOutput,
      });
    } catch {
      return null;
    }
  }, [revisions, from, to]);
  return (
    <section class={`${styles.panel} ${controls.panel} no-print`} aria-label={t.revisions}>
      <h2>{t.revisions}</h2>
      <p>{t.snapshot}</p>
      <RevisionHistory revisions={revisions} />
      {revisions.length < 2 ? (
        <p>{t.needTwo}</p>
      ) : (
        <>
          <label>
            {t.from}
            <select value={from} onChange={(e) => setFrom(Number(e.currentTarget.value))}>
              {revisions.map((r) => (
                <option key={r.revisionNumber} value={r.revisionNumber}>
                  {r.revisionNumber}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.to}
            <select value={to} onChange={(e) => setTo(Number(e.currentTarget.value))}>
              {revisions.map((r) => (
                <option key={r.revisionNumber} value={r.revisionNumber}>
                  {r.revisionNumber}
                </option>
              ))}
            </select>
          </label>
          {comparison ? <RevisionChanges diff={comparison} /> : <p role="alert">{t.invalid}</p>}
        </>
      )}
    </section>
  );
}

function RevisionHistory({ revisions }: { revisions: ConstructionProject['revisions'] }) {
  return (
    <table>
      <thead>
        <tr>
          {[t.revision, t.created, t.comment, ...PROVENANCE_COLUMNS].map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {revisions.map((revision) => (
          <tr key={revision.revisionNumber}>
            <td>{revision.revisionNumber}</td>
            <td title={revision.createdAt}>{formatPlannerDate(revision.createdAt)}</td>
            <td>{revision.comment}</td>
            {revision.calculationOutput ? (
              revisionProvenanceValues(revision).map((value, index) => (
                <td key={PROVENANCE_COLUMNS[index]}>{value}</td>
              ))
            ) : (
              <td colSpan={2}>{t.noCalculationInRevision}</td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RevisionChanges({ diff }: { diff: RevisionDiff }) {
  const quantities = [
    diff.quantities.project.concreteVolume,
    diff.quantities.project.totalRebarWeight,
  ];
  return (
    <div class={styles.report}>
      <h3>
        {t.added} ({diff.added.length})
      </h3>
      <p>{diff.added.map((m) => m.label).join(', ') || t.none}</p>
      <h3>
        {t.removed} ({diff.removed.length})
      </h3>
      <p>{diff.removed.map((m) => m.label).join(', ') || t.none}</p>
      <h3>
        {t.changed} ({diff.changed.length})
      </h3>
      {diff.changed.map((member) => (
        <section key={member.memberId}>
          <h4>{member.label}</h4>
          <table>
            <thead>
              <tr>
                <th scope="col">{t.property}</th>
                <th scope="col">{t.before}</th>
                <th scope="col">{t.after}</th>
              </tr>
            </thead>
            <tbody>
              {member.changes.map((c) => (
                <tr key={c.property}>
                  <td>{memberInputLabel(c.property)}</td>
                  <td>{String(c.oldValue ?? '')}</td>
                  <td>{String(c.newValue ?? '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      <p>
        {t.unchanged}: {diff.unchanged.length}
      </p>
      <table>
        <caption>{t.delta}</caption>
        <thead>
          <tr>
            <th scope="col">{t.quantity}</th>
            <th scope="col">{t.before}</th>
            <th scope="col">{t.after}</th>
            <th scope="col">{t.delta}</th>
          </tr>
        </thead>
        <tbody>
          {quantities.map((q, i) => (
            <tr key={q.unit}>
              <td>{i === 0 ? t.volume : t.weight}</td>
              <td>
                <QuantityValue value={q.oldValue} />
              </td>
              <td>
                <QuantityValue value={q.newValue} />
              </td>
              <td>
                <QuantityValue value={q.delta} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
