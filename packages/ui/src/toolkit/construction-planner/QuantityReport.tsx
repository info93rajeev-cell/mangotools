import type { ConstructionProject } from '@mangotools/runtime';
import { InlineAlert } from '../../primitives/feedback.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { BarShapeSvg, shapeLabel } from './BarShapeSvg.tsx';
import { BbsSchedule } from './BbsSchedule.tsx';
import { displayedShape } from './barReview.ts';
import { barText } from './barStrings.ts';
import type { SavedOutput } from './bbsReport.ts';
import { CardIcon } from './CardIcon.tsx';
import { cutReview } from './cutReview.ts';
import { DiameterDonutSvg, DONUT_COLORS } from './DiameterDonutSvg.tsx';
import evCss from './engineerMemberBbs.module.css';
import { QuantityValue } from './QuantityValue.tsx';
import { screenNumber } from './quantityFormat.ts';
import styles from './quantityReport.module.css';
import { ev3Ui, memberStr, reportStr, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { MemberType } from './types.ts';

function SummaryTable({
  title,
  headers,
  rows,
  decimals,
  swatches,
  grouped,
}: {
  title: string;
  headers: string[];
  rows: string[][];
  /** Decimals for each column after the first. */
  decimals?: number[];
  swatches?: readonly string[];
  grouped?: boolean;
}) {
  return (
    <section
      class={styles.scroll}
      aria-label={title}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard access to scrollable summary table.
      tabIndex={0}
    >
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, i) => (
                <td key={`${headers[i]}-${i}`}>
                  {i === 0 && swatches && (
                    <span
                      class={evCss.swatchDot}
                      style={{ background: swatches[rows.indexOf(row) % swatches.length] }}
                    />
                  )}
                  <QuantityValue
                    value={cell}
                    decimals={i === 0 ? 0 : (decimals?.[i - 1] ?? 3)}
                    grouped={grouped && i > 0}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function ShapeGalleryCard({ output, lang }: { output: SavedOutput; lang: SiteLanguage }) {
  const uniqueShapes = new Map<string, SavedOutput['bbsItems'][number]>();
  for (const item of output.bbsItems) {
    const shape = displayedShape(item.shapeDetails);
    const key = `${shape}-${item.endCondition ?? ''}`;
    if (!uniqueShapes.has(key)) uniqueShapes.set(key, item);
  }
  if (uniqueShapes.size === 0) return null;

  return (
    <div class={evCss.cardPanel}>
      <div class={evCss.cardHeaderRow}>
        <div class={evCss.cardHeaderLead}>
          <span class={evCss.blueIconBox}>
            <Icon name="ruler" />
          </span>
          <h3 class={evCss.panelHeading}>{studioText(ev3Ui.shapeGalleryHeading, lang)}</h3>
        </div>
      </div>
      <div class={evCss.shapeGalleryGrid}>
        {Array.from(uniqueShapes.entries()).map(([key, item]) => (
          <div key={key} class={evCss.shapeTile}>
            <BarShapeSvg
              shapeType={displayedShape(item.shapeDetails)}
              endCondition={item.endCondition}
              dimensionsMm={item.shapeDetails.dimensionsMm}
              lang={lang}
            />
            <span>{shapeLabel(displayedShape(item.shapeDetails), lang)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DiameterPanel({
  output,
  lang,
  weightDp,
}: {
  output: SavedOutput;
  lang: SiteLanguage;
  weightDp: number;
}) {
  const dia = output.summaryByDiameter;
  const allWeight = dia.reduce((sum, s) => sum + (Number(s.totalWeightKg) || 0), 0);
  return (
    <div class={evCss.cardPanel}>
      <div class={evCss.cardHeaderRow}>
        <h3 class={evCss.panelHeading}>
          <CardIcon name="chart-pie" />
          {reportStr('byDiameter', lang)}
        </h3>
      </div>
      <DiameterDonutSvg rows={dia} totalWeightKg={output.totalRebarWeightKg} lang={lang} />
      <SummaryTable
        title={reportStr('byDiameter', lang)}
        headers={[
          reportStr('diameter', lang),
          reportStr('length', lang),
          reportStr('weight', lang),
          reportStr('tonnes', lang),
          '%',
        ]}
        swatches={DONUT_COLORS}
        grouped={weightDp === 1}
        decimals={[weightDp, weightDp, 3, 1]}
        rows={dia.map((s) => [
          s.diameterMm,
          s.totalLengthM,
          s.totalWeightKg,
          s.totalWeightTonnes,
          String(allWeight > 0 ? ((Number(s.totalWeightKg) || 0) / allWeight) * 100 : 0),
        ])}
      />
    </div>
  );
}

export function QuantityReport({
  output,
  project = null,
  lang = 'en',
  filterType = 'all',
  includeSchedule = true,
  precise = false,
  onOpenDrawingMark,
}: {
  output: SavedOutput;
  project?: ConstructionProject | null;
  lang?: SiteLanguage;
  filterType?: 'all' | MemberType;
  includeSchedule?: boolean;
  /** Print keeps three decimals; the screen shows one for weights. */
  precise?: boolean;
  onOpenDrawingMark?: (drawingId: string, memberId?: string) => void;
}) {
  const totalLenNum = output.summaryByDiameter.reduce(
    (sum, s) => sum + (Number(s.totalLengthM) || 0),
    0,
  );
  const filteredItems =
    filterType === 'all'
      ? output.bbsItems
      : output.bbsItems.filter((item) => item.memberType === filterType);
  const revision = project?.revisions.find((r) => r.calculationOutput === output);
  const blocked = output.bbsItems.filter(
    (i) => cutReview(i, project, revision).state === 'no',
  ).length;
  const filteredOutput: SavedOutput = { ...output, bbsItems: filteredItems };
  const weightDp = precise ? 3 : 1;

  return (
    <div class={`${styles.report} ${evCss.studioSection}`}>
      {blocked > 0 && (
        <InlineAlert tone="danger" role="note">
          <p data-not-for-cutting="">
            <strong>{blocked}</strong> {barText('notForCuttingBanner', lang)}
          </p>
        </InlineAlert>
      )}
      <div class={evCss.bbsTopGrid}>
        <div class={evCss.cardPanel}>
          <div class={evCss.cardHeaderRow}>
            <div class={evCss.cardHeaderLead}>
              <span class={evCss.blueIconBox}>
                <Icon name="chart-column" />
              </span>
              <h3 class={evCss.panelHeading}>{reportStr('totals', lang)}</h3>
            </div>
            <span class={evCss.badgeSuccess}>✓</span>
          </div>
          <dl class={evCss.kpiGrid}>
            <div class={evCss.kpiTile}>
              <dt>
                <CardIcon name="box" tone="green" />
                {reportStr('volume', lang)}
              </dt>
              <dd>
                <QuantityValue value={output.totalConcreteVolumeM3} />
              </dd>
            </div>
            <div class={evCss.kpiTile}>
              <dt>
                <CardIcon name="weight" tone="blue" />
                {reportStr('weight', lang)}
              </dt>
              <dd>
                <QuantityValue
                  value={output.totalRebarWeightKg}
                  decimals={weightDp}
                  grouped={!precise}
                />
              </dd>
            </div>
            <div class={evCss.kpiTile}>
              <dt>
                <CardIcon name="scale" tone="amber" />
                {reportStr('tonnes', lang)}
              </dt>
              <dd>
                <QuantityValue value={output.totalRebarWeightTonnes} />
              </dd>
            </div>
            <div class={evCss.kpiTile}>
              <dt>
                <CardIcon name="ruler" tone="red" />
                {studioText(ev3Ui.cuttingLengthTotal, lang)}
              </dt>
              <dd>{screenNumber(String(totalLenNum), precise ? 3 : 1)}</dd>
            </div>
          </dl>
          <p class={evCss.mutedNote}>{barText('overlapRule', lang)}</p>
          <SummaryTable
            title={reportStr('byType', lang)}
            headers={[
              reportStr('type', lang),
              reportStr('volume', lang),
              reportStr('weight', lang),
              reportStr('tonnes', lang),
            ]}
            decimals={[3, weightDp, 3]}
            grouped={!precise}
            rows={output.summaryByMemberType.map((s) => [
              memberStr(s.memberType, lang),
              s.concreteVolumeM3,
              s.totalRebarWeightKg,
              s.totalRebarWeightTonnes,
            ])}
          />
          <SummaryTable
            title={reportStr('concrete', lang)}
            headers={[reportStr('grade', lang), reportStr('volume', lang)]}
            rows={output.summaryByConcreteGrade.map((s) => [s.concreteGrade, s.volumeM3])}
          />
        </div>

        <DiameterPanel output={output} lang={lang} weightDp={weightDp} />
      </div>

      <ShapeGalleryCard output={filteredOutput} lang={lang} />

      {includeSchedule && (
        <div class={evCss.cardPanel}>
          <BbsSchedule
            revision={revision}
            output={filteredOutput}
            project={project}
            lang={lang}
            onOpenDrawingMark={onOpenDrawingMark}
          />
        </div>
      )}
    </div>
  );
}
