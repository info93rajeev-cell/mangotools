import { PrintMemberProgressSection } from './PrintMemberProgressSection.tsx';
import { PrintQuantityReport } from './PrintQuantityReport.tsx';
import { PrintSummaryView } from './PrintSummaryView.tsx';
import { SitePrintSummary } from './site/SitePrintSummary.tsx';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

export function PlannerPrintReports({
  planner: p,
  printRevision,
}: {
  planner: ReturnType<typeof useConstructionPlanner>;
  printRevision?: number;
}) {
  if (!p.project) return null;
  const all = p.printTarget === 'all';
  const sections = p.reportSections;
  return (
    <>
      {all && sections.overview && (
        <PrintSummaryView
          project={p.project}
          overview={p.overview}
          metrics={p.metrics}
          sheets={p.sheets}
          recentWork={p.recentWork}
          lang={p.siteLang}
        />
      )}
      {(all ? sections.quantities : p.printTarget === 'bbs') && (
        <PrintQuantityReport
          project={p.project}
          revisionNumber={p.printTarget === 'bbs' ? printRevision : undefined}
          lang={p.siteLang}
        />
      )}
      {all && sections.progress && (
        <PrintMemberProgressSection project={p.project} lang={p.siteLang} />
      )}
      <SitePrintSummary
        project={p.project}
        lang={p.siteLang}
        hidden={all ? !sections.progress : p.printTarget !== 'site'}
      />
    </>
  );
}
