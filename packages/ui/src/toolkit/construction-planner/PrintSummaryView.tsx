import type { ConstructionProject } from '@mangotools/runtime';
import { markCountForSheet } from './drawingLinkHelpers.ts';
import { memberStrings } from './memberStrings.ts';
import css from './printReport.module.css';
import { printOverview, printPageRules } from './printReport.ts';
import { formatPlannerDate } from './quantityFormat.ts';
import { reportStrings as t } from './reportStrings.ts';
import type {
  ProjectOverviewState,
  ProjectSummaryMetrics,
  RecentWorkItem,
  SheetMetadata,
} from './types.ts';

interface Props {
  project?: ConstructionProject | null;
  overview: ProjectOverviewState;
  metrics: ProjectSummaryMetrics;
  sheets: SheetMetadata[];
  recentWork: RecentWorkItem[];
}
export function PrintSummaryView({ project = null, overview, metrics, sheets, recentWork }: Props) {
  return (
    <div class={css.paper} data-construction-report="" aria-hidden="true">
      <style>{printPageRules()}</style>
      <header>
        <h1>{overview.projectName}</h1>
        <p>{formatPlannerDate(new Date().toISOString(), false)}</p>
        {printOverview(overview).map(([label, value]) => (
          <p key={label}>
            <strong>{label}:</strong> {value}
          </p>
        ))}
      </header>
      <h2>{t.overview}</h2>
      <PrintMemberCounts metrics={metrics} />
      {sheets.length > 0 && <PrintSheets sheets={sheets} project={project} />}
      {recentWork.length > 0 && <PrintRecentWork items={recentWork} />}
    </div>
  );
}
function PrintSheets({
  sheets,
  project,
}: {
  sheets: SheetMetadata[];
  project: ConstructionProject | null;
}) {
  return (
    <section>
      <h2>{t.drawings}</h2>
      <table>
        <thead>
          <tr>
            {[t.sheet, t.title, t.category, t.revision, t.status, 'Marks'].map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheets.map((sheet) => (
            <tr key={sheet.id}>
              <td>{sheet.sheetNumber}</td>
              <td>{sheet.name}</td>
              <td>{sheet.category}</td>
              <td>{sheet.revision}</td>
              <td>{sheet.status}</td>
              <td>{markCountForSheet(project, sheet.id)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function PrintMemberCounts({ metrics }: { metrics: ProjectSummaryMetrics }) {
  const counts = [
    [t.totalMembers, metrics.totalMembers],
    [memberStrings.footing, metrics.footingsCount],
    [memberStrings.column, metrics.columnsCount],
    [memberStrings.beam, metrics.beamsCount],
    [memberStrings.slab, metrics.slabsCount],
  ];
  return (
    <dl class={css.counts}>
      {counts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function PrintRecentWork({ items }: { items: RecentWorkItem[] }) {
  return (
    <section>
      <h2>{t.savedMembers}</h2>
      <table>
        <thead>
          <tr>
            {[t.member, t.type, t.portion, t.status, t.created].map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{memberStrings[item.memberType]}</td>
              <td>{item.portion}</td>
              <td>{item.status}</td>
              <td>{formatPlannerDate(item.lastUpdated)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
