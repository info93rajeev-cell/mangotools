import { PrintMemberProgressSection } from './PrintMemberProgressSection.tsx';
import { PrintQuantityReport } from './PrintQuantityReport.tsx';
import { PrintSummaryView } from './PrintSummaryView.tsx';
import { SitePrintSummary } from './site/SitePrintSummary.tsx';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

export function PlannerPrintReports({
  planner: p,
}: {
  planner: ReturnType<typeof useConstructionPlanner>;
}) {
  if (!p.project) return null;
  const sections = p.reportSections;
  return (
    <>
      {sections.overview && (
        <PrintSummaryView
          project={p.project}
          overview={p.overview}
          metrics={p.metrics}
          sheets={p.sheets}
          recentWork={p.recentWork}
        />
      )}
      {sections.quantities && <PrintQuantityReport project={p.project} />}
      {sections.progress && <PrintMemberProgressSection project={p.project} lang={p.siteLang} />}
      {sections.progress && <SitePrintSummary project={p.project} lang={p.siteLang} />}
    </>
  );
}
