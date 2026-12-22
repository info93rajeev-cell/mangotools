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
  return (
    <>
      <PrintSummaryView
        overview={p.overview}
        metrics={p.metrics}
        sheets={p.sheets}
        recentWork={p.recentWork}
      />
      <PrintQuantityReport project={p.project} />
      <SitePrintSummary project={p.project} lang={p.siteLang} />
    </>
  );
}
