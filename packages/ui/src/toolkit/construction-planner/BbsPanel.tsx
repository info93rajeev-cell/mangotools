import type { ConstructionProject } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { barText } from './barStrings.ts';
import { downloadBbs } from './bbsReport.ts';
import plannerCss from './constructionPlanner.module.css';
import { EmptyMembers } from './EmptyMembers.tsx';
import evCss from './engineerMemberBbs.module.css';
import { QuantityReport } from './QuantityReport.tsx';
import { formatPlannerDate } from './quantityFormat.ts';
import { ev3Ui, memberStr, reportStr, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { MemberType } from './types.ts';

export function BbsPanel({
  project,
  lang = 'en',
  onOpenDrawingMark,
  onPrint,
  onOpenDrawings,
  onAddPart,
}: {
  project: ConstructionProject | null;
  lang?: SiteLanguage;
  onOpenDrawingMark?: (drawingId: string, memberId?: string) => void;
  onPrint?: (revisionNumber: number) => void;
  onOpenDrawings?: () => void;
  onAddPart?: () => void;
}) {
  const [selected, setSelected] = useState(project?.currentRevisionNumber ?? 1);
  const [filterType, setFilterType] = useState<'all' | MemberType>('all');
  const revision = project?.revisions.find((r) => r.revisionNumber === selected);

  return (
    <section class={`${evCss.studioSection} no-print`} aria-label={reportStr('bbs', lang)}>
      <div class={evCss.cardPanel}>
        <div class={evCss.cardHeaderRow}>
          <div class={evCss.cardHeaderLead}>
            <span class={evCss.blueIconBox}>
              <Icon name="layers" />
            </span>
            <div>
              <h2 class={plannerCss.tabTitle}>{reportStr('bbs', lang)}</h2>
              <p class={evCss.mutedNote}>{reportStr('snapshot', lang)}</p>
            </div>
          </div>
          {revision?.calculationOutput && project && (
            <div class={evCss.controlGroup}>
              <Button
                type="button"
                variant="primary"
                icon="download"
                onClick={() => downloadBbs(project, selected)}
              >
                {reportStr('csv', lang)}
              </Button>
              {onPrint && (
                <Button
                  type="button"
                  variant="secondary"
                  icon="printer"
                  onClick={() => onPrint(selected)}
                >
                  {studioText(ev3Ui.printReportBtn, lang)}
                </Button>
              )}
            </div>
          )}
        </div>

        <div class={evCss.controlsRow}>
          <div class={evCss.controlGroup}>
            <label class={evCss.fieldLabel}>
              <span>{reportStr('revision', lang)}</span>
              <select
                class={evCss.selectBox}
                value={selected}
                onChange={(e) => setSelected(Number(e.currentTarget.value))}
              >
                {project?.revisions.map((r) => (
                  <option key={r.revisionNumber} value={r.revisionNumber}>
                    {r.revisionNumber} · {formatPlannerDate(r.createdAt, true, lang)}
                  </option>
                ))}
              </select>
            </label>
            <label class={evCss.fieldLabel}>
              <span>{studioText(ev3Ui.filterMemberType, lang)}</span>
              <select
                class={evCss.selectBox}
                value={filterType}
                onChange={(e) => setFilterType(e.currentTarget.value as 'all' | MemberType)}
              >
                <option value="all">{studioText(ev3Ui.filterAllTypes, lang)}</option>
                {(['footing', 'column', 'beam', 'slab'] as const).map((type) => (
                  <option key={type} value={type}>
                    {memberStr(type, lang)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {revision?.members
        .filter((m) => m.memberType === 'slab' && !m.mainBarsRunAlong)
        .map((m) => (
          <strong key={m.id}>
            {m.label} · {barText('confirm', lang)}
          </strong>
        ))}
      {revision?.members
        .filter((m) => revision.memberQueries?.[m.id])
        .map((m) => (
          <p key={m.id}>
            {m.label} · {barText('query', lang)} — {revision.memberQueries?.[m.id]}
          </p>
        ))}
      {!revision?.calculationOutput ? (
        <EmptyMembers
          text={reportStr('empty', lang)}
          {...{ project, lang, onOpenDrawings, onAddPart }}
        />
      ) : (
        <QuantityReport
          output={revision.calculationOutput}
          project={project}
          lang={lang}
          filterType={filterType}
          onOpenDrawingMark={onOpenDrawingMark}
        />
      )}

      <div class={evCss.cardPanel}>
        <p class={evCss.mutedNote}>{reportStr('review', lang)}</p>
      </div>
    </section>
  );
}
