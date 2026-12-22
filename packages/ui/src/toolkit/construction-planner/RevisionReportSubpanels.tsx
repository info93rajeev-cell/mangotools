import type { ConstructionProject, RevisionDiff } from '@mangotools/runtime';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { markCountForSheet, stageTitleForId } from './drawingLinkHelpers.ts';
import evCss from './engineerMemberBbs.module.css';
import { PROVENANCE_COLUMNS, revisionProvenanceValues } from './printReport.ts';
import { QuantityValue } from './QuantityValue.tsx';
import { formatPlannerDate, formatQuantity } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { memberInputLabel } from './reportLabels.ts';
import { SectionSketchSvg } from './SectionSketchSvg.tsx';
import { ev4Strings } from './site/engineerStageStrings.ts';
import { reportStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { ReportSectionFlags } from './usePlannerControls.ts';

type Revision = ConstructionProject['revisions'][number];

export function RevisionTotalsStrip({
  project,
  lang,
}: {
  project: ConstructionProject | null;
  lang: SiteLanguage;
}) {
  const rev = project?.revisions.find((r) => r.revisionNumber === project.currentRevisionNumber);
  const stages = project?.site?.stages ?? [];
  const doneStages = stages.filter((s) => s.status === 'done').length;
  const vol = rev?.calculationOutput?.totalConcreteVolumeM3;
  const steel = rev?.calculationOutput?.totalRebarWeightKg;
  const tiles = [
    [reportStr('volume', lang), vol !== undefined ? `${formatQuantity(vol, 3)} m³` : '—'],
    [reportStr('weight', lang), steel !== undefined ? `${formatQuantity(steel, 3)} kg` : '—'],
    [reportStr('totalMembers', lang), String(rev?.members.length ?? 0)],
    [ev4Strings.revStagesDoneLabel[lang], `${doneStages} / ${stages.length}`],
  ];
  return (
    <dl class={evCss.kpiGrid} aria-label={ev4Strings.revTotalsHeading[lang]}>
      {tiles.map(([label, value]) => (
        <div key={label} class={evCss.kpiTile}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RevisionHistoryTable({
  revisions,
  lang,
}: {
  revisions: Revision[];
  lang: SiteLanguage;
}) {
  const headers = [
    reportStr('revision', lang),
    reportStr('created', lang),
    reportStr('comment', lang),
    ...PROVENANCE_COLUMNS,
  ];
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard scrolling for responsive table
    <div class={styles.tableWrap} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {headers.map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {revisions.map((revision) => (
            <tr key={revision.revisionNumber}>
              <td>#{revision.revisionNumber}</td>
              <td title={revision.createdAt}>{formatPlannerDate(revision.createdAt)}</td>
              <td>{revision.comment}</td>
              {revision.calculationOutput ? (
                revisionProvenanceValues(revision).map((value, index) => (
                  <td key={PROVENANCE_COLUMNS[index]}>{value}</td>
                ))
              ) : (
                <td colSpan={2}>{reportStr('noCalculationInRevision', lang)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SectionComparisonSketches({
  diff,
  oldRev,
  newRev,
  lang,
}: {
  diff: RevisionDiff;
  oldRev: Revision | undefined;
  newRev: Revision | undefined;
  lang: SiteLanguage;
}) {
  const targetId = diff.changed[0]?.memberId ?? diff.unchanged[0]?.id;
  if (!targetId || !oldRev || !newRev) return null;
  const oldMember = oldRev.members.find((m) => m.id === targetId);
  const newMember = newRev.members.find((m) => m.id === targetId);
  if (!oldMember || !newMember) return null;
  return (
    <div>
      <h4>{ev4Strings.revSectionCompareHeading[lang]}</h4>
      <div class={evCss.compareSketches}>
        <div class={evCss.sketchCard}>
          <span class={evCss.quickLabel}>
            {ev4Strings.revOldLabel[lang]} (#{oldRev.revisionNumber}) · {oldMember.label}
          </span>
          <SectionSketchSvg member={oldMember} lang={lang} />
        </div>
        <div class={evCss.sketchCard}>
          <span class={evCss.quickLabel}>
            {ev4Strings.revNewLabel[lang]} (#{newRev.revisionNumber}) · {newMember.label}
          </span>
          <SectionSketchSvg member={newMember} lang={lang} />
        </div>
      </div>
    </div>
  );
}

export function RevisionChangesPanel({
  diff,
  oldRev,
  newRev,
  lang,
}: {
  diff: RevisionDiff;
  oldRev: Revision | undefined;
  newRev: Revision | undefined;
  lang: SiteLanguage;
}) {
  const quantities = [
    diff.quantities.project.concreteVolume,
    diff.quantities.project.totalRebarWeight,
  ];
  return (
    <div class={styles.report}>
      <SectionComparisonSketches diff={diff} oldRev={oldRev} newRev={newRev} lang={lang} />
      <h3>
        {reportStr('added', lang)} ({diff.added.length})
      </h3>
      <p>{diff.added.map((m) => m.label).join(', ') || reportStr('none', lang)}</p>
      <h3>
        {reportStr('removed', lang)} ({diff.removed.length})
      </h3>
      <p>{diff.removed.map((m) => m.label).join(', ') || reportStr('none', lang)}</p>
      <h3>
        {reportStr('changed', lang)} ({diff.changed.length})
      </h3>
      {diff.changed.map((member) => (
        <section key={member.memberId}>
          <h4>{member.label}</h4>
          <table>
            <thead>
              <tr>
                <th scope="col">{reportStr('property', lang)}</th>
                <th scope="col">{reportStr('before', lang)}</th>
                <th scope="col">{reportStr('after', lang)}</th>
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
        {reportStr('unchanged', lang)}: {diff.unchanged.length}
      </p>
      <table>
        <caption>{reportStr('delta', lang)}</caption>
        <thead>
          <tr>
            <th scope="col">{reportStr('quantity', lang)}</th>
            <th scope="col">{reportStr('before', lang)}</th>
            <th scope="col">{reportStr('after', lang)}</th>
            <th scope="col">{reportStr('delta', lang)}</th>
          </tr>
        </thead>
        <tbody>
          {quantities.map((q, i) => (
            <tr key={q.unit}>
              <td>{i === 0 ? reportStr('volume', lang) : reportStr('weight', lang)}</td>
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

export function RevisionHoldPointsCard({
  project,
  lang,
}: {
  project: ConstructionProject | null;
  lang: SiteLanguage;
}) {
  const stages = project?.site?.stages ?? [];
  const entries = stages.filter((s) => Boolean(s.holdPointConfirmedBy || s.note?.trim()));
  const sheets = project?.drawings ?? [];
  return (
    <section class={evCss.cardPanel} aria-label={ev4Strings.revApprovalsTitle[lang]}>
      <div class={evCss.cardHeaderLead}>
        <span class={evCss.blueIconBox} aria-hidden="true">
          <Icon name="shield-check" />
        </span>
        <h3 class={evCss.panelHeading}>{ev4Strings.revApprovalsTitle[lang]}</h3>
      </div>
      {entries.length === 0 ? (
        <p class={evCss.mutedNote}>{ev4Strings.revNoConfirmations[lang]}</p>
      ) : (
        <ul class={evCss.savedList}>
          {entries.map((s) => (
            <li key={s.id} class={evCss.savedCard}>
              <div class={evCss.savedMeta}>
                <strong>{stageTitleForId(stages, s.id, lang) ?? s.id}</strong>
                {s.note?.trim() && <span class={evCss.savedSub}>{s.note}</span>}
              </div>
              {s.holdPointConfirmedBy && (
                <span class={evCss.badgeSuccess}>{s.holdPointConfirmedBy}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {sheets.length > 0 && (
        <div class={evCss.quickRow}>
          <span class={evCss.quickLabel}>{reportStr('drawings', lang)}:</span>
          {sheets.map((sh) => (
            <span key={sh.id} class={evCss.badgeMuted}>
              {sh.sheetNumber} · {markCountForSheet(project, sh.id)}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

export function RevisionReportBuilderCard({
  reportSections,
  onToggleReportSection,
  onPrint,
  lang,
}: {
  reportSections: ReportSectionFlags;
  onToggleReportSection?: (key: keyof ReportSectionFlags) => void;
  onPrint?: () => void;
  lang: SiteLanguage;
}) {
  const options: Array<[keyof ReportSectionFlags, string]> = [
    ['overview', ev4Strings.reportSecOverview[lang]],
    ['quantities', ev4Strings.reportSecQuantities[lang]],
    ['progress', ev4Strings.reportSecProgress[lang]],
  ];
  return (
    <section class={evCss.cardPanel} aria-label={ev4Strings.reportBuilderTitle[lang]}>
      <div class={evCss.cardHeaderLead}>
        <span class={evCss.blueIconBox} aria-hidden="true">
          <Icon name="printer" />
        </span>
        <h3 class={evCss.panelHeading}>{ev4Strings.reportBuilderTitle[lang]}</h3>
      </div>
      <div class={evCss.checkList}>
        {options.map(([key, label]) => (
          <label key={key} class={evCss.checkOption}>
            <input
              type="checkbox"
              checked={reportSections[key]}
              onChange={() => onToggleReportSection?.(key)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {onPrint && (
        <Button variant="primary" icon="printer" onClick={onPrint}>
          {reportStr('print', lang)}
        </Button>
      )}
    </section>
  );
}
