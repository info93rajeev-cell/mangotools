import { type ConstructionProject, diffProjectRevisions } from '@mangotools/runtime';
import { useMemo, useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import plannerCss from './constructionPlanner.module.css';
import evCss from './engineerMemberBbs.module.css';
import {
  RevisionChangesPanel,
  RevisionHistoryTable,
  RevisionHoldPointsCard,
  RevisionReportBuilderCard,
  RevisionTotalsStrip,
} from './RevisionReportSubpanels.tsx';
import { reportStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { ReportSectionFlags } from './usePlannerControls.ts';

const DEFAULT_SECTIONS: ReportSectionFlags = {
  overview: true,
  quantities: true,
  progress: true,
};

interface RevisionPanelProps {
  project: ConstructionProject | null;
  lang?: SiteLanguage;
  reportSections?: ReportSectionFlags;
  onToggleReportSection?: (key: keyof ReportSectionFlags) => void;
  onPrint?: () => void;
}

export function RevisionPanel({
  project,
  lang = 'en',
  reportSections = DEFAULT_SECTIONS,
  onToggleReportSection,
  onPrint,
}: RevisionPanelProps) {
  const revisions = project?.revisions ?? [];
  const [from, setFrom] = useState(revisions.at(-2)?.revisionNumber ?? 1);
  const [to, setTo] = useState(project?.currentRevisionNumber ?? 1);
  const oldRev = revisions.find((r) => r.revisionNumber === from);
  const newRev = revisions.find((r) => r.revisionNumber === to);
  const comparison = useMemo(() => {
    if (!oldRev || !newRev) return null;
    try {
      return diffProjectRevisions(oldRev.members, newRev.members, {
        oldOutput: oldRev.calculationOutput,
        newOutput: newRev.calculationOutput,
      });
    } catch {
      return null;
    }
  }, [oldRev, newRev]);

  return (
    <section class={`${evCss.studioSection} no-print`} aria-label={reportStr('revisions', lang)}>
      <div class={evCss.cardPanel}>
        <div class={evCss.cardHeaderRow}>
          <div class={evCss.cardHeaderLead}>
            <span class={evCss.blueIconBox} aria-hidden="true">
              <Icon name="history" />
            </span>
            <h2 class={plannerCss.tabTitle}>{reportStr('revisions', lang)}</h2>
          </div>
          {onPrint && (
            <Button variant="secondary" icon="printer" onClick={onPrint}>
              {reportStr('print', lang)}
            </Button>
          )}
        </div>
        <p class={evCss.mutedNote}>{reportStr('snapshot', lang)}</p>
        <RevisionTotalsStrip project={project} lang={lang} />
        <RevisionHistoryTable revisions={revisions} lang={lang} />
      </div>

      <div class={evCss.twoColGrid}>
        <div class={evCss.cardPanel}>
          {revisions.length < 2 ? (
            <p class={evCss.mutedNote}>{reportStr('needTwo', lang)}</p>
          ) : (
            <>
              <div class={evCss.controlGroup}>
                <label class={evCss.fieldLabel}>
                  <span>{reportStr('from', lang)}</span>
                  <select
                    class={evCss.selectBox}
                    value={from}
                    onChange={(e) => setFrom(Number(e.currentTarget.value))}
                  >
                    {revisions.map((r) => (
                      <option key={r.revisionNumber} value={r.revisionNumber}>
                        {r.revisionNumber}
                      </option>
                    ))}
                  </select>
                </label>
                <label class={evCss.fieldLabel}>
                  <span>{reportStr('to', lang)}</span>
                  <select
                    class={evCss.selectBox}
                    value={to}
                    onChange={(e) => setTo(Number(e.currentTarget.value))}
                  >
                    {revisions.map((r) => (
                      <option key={r.revisionNumber} value={r.revisionNumber}>
                        {r.revisionNumber}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {comparison ? (
                <RevisionChangesPanel
                  diff={comparison}
                  oldRev={oldRev}
                  newRev={newRev}
                  lang={lang}
                />
              ) : (
                <p role="alert">{reportStr('invalid', lang)}</p>
              )}
            </>
          )}
        </div>
        <div class={evCss.studioSection}>
          <RevisionHoldPointsCard project={project} lang={lang} />
          <RevisionReportBuilderCard
            reportSections={reportSections}
            onToggleReportSection={onToggleReportSection}
            onPrint={onPrint}
            lang={lang}
          />
        </div>
      </div>
    </section>
  );
}
