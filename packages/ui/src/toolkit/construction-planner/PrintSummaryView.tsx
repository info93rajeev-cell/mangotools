import type { ConstructionProject } from '@mangotools/runtime';
import { markCountForSheet } from './drawingLinkHelpers.ts';
import css from './printReport.module.css';
import { printOverview, printPageRules } from './printReport.ts';
import { formatPlannerDate } from './quantityFormat.ts';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import { memberStr, reportStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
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
  lang?: SiteLanguage;
}
function statusText(status: RecentWorkItem['status'], lang: SiteLanguage): string {
  const calculated = status === 'Calculated';
  return engineerText(calculated ? es.statusCalculated : es.statusDraft, lang);
}
// English paper keeps the saved words; Hindi paper translates them.
function categoryText(category: SheetMetadata['category'], lang: SiteLanguage): string {
  const labels = {
    unsorted: es.unsortedLabel,
    architectural: es.archPlanLabel,
    structural: es.structPlanLabel,
    'section-elevation': es.secElevLabel,
    'member-details': es.memberDetailsLabel,
  };
  return lang === 'hi' ? engineerText(labels[category], lang) : category;
}

function sheetStatusText(status: SheetMetadata['status'], lang: SiteLanguage): string {
  if (lang !== 'hi') return status;
  return engineerText(status === 'Uploaded' ? es.uploadedSuffix : es.pendingSheets, lang);
}

export function PrintSummaryView({ project = null, lang = 'en', ...props }: Props) {
  const { overview, metrics, sheets, recentWork } = props;
  return (
    <div class={css.paper} data-construction-report="" aria-hidden="true">
      <style>{printPageRules(lang)}</style>
      <header>
        <h1>{overview.projectName}</h1>
        <p>{formatPlannerDate(new Date().toISOString(), false, lang)}</p>
        {printOverview(overview, lang).map(([label, value]) => (
          <p key={label}>
            <strong>{label}:</strong> {value}
          </p>
        ))}
      </header>
      <h2>{reportStr('overview', lang)}</h2>
      <PrintMemberCounts metrics={metrics} lang={lang} />
      {sheets.length > 0 && <PrintSheets sheets={sheets} project={project} lang={lang} />}
      {recentWork.length > 0 && <PrintRecentWork items={recentWork} lang={lang} />}
    </div>
  );
}
function PrintSheets({
  sheets,
  project,
  lang,
}: {
  sheets: SheetMetadata[];
  project: ConstructionProject | null;
  lang: SiteLanguage;
}) {
  const heads = ['sheet', 'title', 'category', 'revision', 'status', 'marks'] as const;
  return (
    <section>
      <h2>{reportStr('drawings', lang)}</h2>
      <table>
        <thead>
          <tr>
            {heads.map((key) => (
              <th key={key}>{reportStr(key, lang)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheets.map((sheet) => (
            <tr key={sheet.id}>
              <td>{sheet.sheetNumber}</td>
              <td>{sheet.name}</td>
              <td>{categoryText(sheet.category, lang)}</td>
              <td>{sheet.revision}</td>
              <td>{sheetStatusText(sheet.status, lang)}</td>
              <td>{markCountForSheet(project, sheet.id)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function PrintMemberCounts({
  metrics,
  lang,
}: {
  metrics: ProjectSummaryMetrics;
  lang: SiteLanguage;
}) {
  const counts = [
    [reportStr('totalMembers', lang), metrics.totalMembers],
    [memberStr('footing', lang), metrics.footingsCount],
    [memberStr('column', lang), metrics.columnsCount],
    [memberStr('beam', lang), metrics.beamsCount],
    [memberStr('slab', lang), metrics.slabsCount],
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
function PrintRecentWork({ items, lang }: { items: RecentWorkItem[]; lang: SiteLanguage }) {
  const heads = ['member', 'type', 'portion', 'status', 'created'] as const;
  return (
    <section>
      <h2>{reportStr('savedMembers', lang)}</h2>
      <table>
        <thead>
          <tr>
            {heads.map((key) => (
              <th key={key}>{reportStr(key, lang)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{memberStr(item.memberType, lang)}</td>
              <td>{item.portion}</td>
              <td>{statusText(item.status, lang)}</td>
              <td>{formatPlannerDate(item.lastUpdated, false, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
