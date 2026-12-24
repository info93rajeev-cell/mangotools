import type { ConstructionProject, DrawingReference } from '@mangotools/runtime';
import { Button } from '../../primitives/Button.tsx';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import {
  BuildPartsOverlay,
  BuildPartsPanel,
  type DrawingBuildParts,
} from './DrawingBuildParts.tsx';
import { DrawingControls } from './DrawingControls.tsx';
import { DrawingMarkOverlay } from './DrawingMarkOverlay.tsx';
import { DrawingPdfCanvas } from './DrawingPdfCanvas.tsx';
import { DrawingPlacement } from './DrawingPlacement.tsx';
import { DrawingProposalsBar, DrawingProposalsOverlay } from './DrawingProposalsOverlay.tsx';
import { DrawingRooms } from './DrawingRooms.tsx';
import { DrawingSchedule } from './DrawingSchedule.tsx';
import { DrawingStepsBar } from './DrawingStepsBar.tsx';
import { DrawingFiltersBar, KeyboardMarksStrip } from './DrawingWorkspaceSubpanels.tsx';
import { DRAWING_BASE_WIDTH } from './drawingViewGeometry.ts';
import wsCss from './drawingWorkspaceLayout.module.css';
import { DxfColumn } from './dxf/DxfColumn.tsx';
import { scheduleText } from './scheduleStrings.ts';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { useDrawingProposals } from './useDrawingProposals.ts';
import type { useDrawingSource } from './useDrawingSource.ts';
import type { useDrawingViewport } from './useDrawingViewport.ts';
import type { WorkspaceController } from './useDrawingWorkspace.ts';

function DrawingStageArea({
  ws,
  source,
  viewport,
  drawing,
  proposals,
  buildParts,
  page,
  zoom,
  lang,
}: {
  ws: WorkspaceController;
  source: ReturnType<typeof useDrawingSource>;
  viewport: ReturnType<typeof useDrawingViewport>;
  drawing: DrawingReference | undefined;
  proposals: ReturnType<typeof useDrawingProposals>;
  buildParts: DrawingBuildParts;
  page: number;
  zoom: number;
  lang: SiteLanguage;
}) {
  return (
    <>
      {source.loading && <p role="status">{t.loadingDrawing}</p>}
      {source.error && <p role="alert">{source.error}</p>}
      <section
        ref={viewport.ref}
        onPointerDown={viewport.onPointerDown}
        onPointerMove={viewport.onPointerMove}
        onPointerUp={viewport.onPointerUp}
        onLostPointerCapture={viewport.onLostPointerCapture}
        class={`${wsCss.canvasViewport} ${ws.markingMode ? wsCss.canvasViewportMarking : ''}`}
        aria-label={t.drawingViewport}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need to pan the drawing viewport.
        tabIndex={0}
      >
        <div
          ref={ws.marking.stageRef}
          class={wsCss.canvasStage}
          onPointerDown={ws.marking.onStagePointerDown}
          onPointerMove={ws.marking.onStagePointerMove}
          onPointerUp={ws.marking.onStagePointerUp}
        >
          {source.pdf && (
            <DrawingPdfCanvas
              doc={source.pdf}
              page={Math.min(page, source.pdf.numPages)}
              zoom={zoom}
              onError={source.setError}
            />
          )}
          {source.imageUrl && (
            <img
              src={source.imageUrl}
              draggable={false}
              alt={drawing?.title ?? drawing?.fileName ?? t.sheetTitle}
              style={{ width: `${DRAWING_BASE_WIDTH * zoom}px`, maxWidth: 'none' }}
              onError={() => source.setError(t.drawingRenderFailed)}
            />
          )}
          <DrawingMarkOverlay
            marks={ws.visibleMarks}
            selectedMemberId={ws.selectedMember?.id ?? null}
            draftBox={ws.marking.draftBox}
            firstCorner={ws.marking.firstCorner}
            markingMode={ws.markingMode}
            lang={lang}
            onSelectMember={(memberId) => ws.pickMember(memberId)}
          />
          <BuildPartsOverlay view={buildParts} lang={lang} />
          <DrawingProposalsOverlay
            proposals={proposals.proposals}
            lang={lang}
            onAcceptOne={proposals.acceptOne}
          />
        </div>
      </section>
      <KeyboardMarksStrip
        marks={ws.visibleMarks}
        selectedMemberId={ws.selectedMember?.id ?? null}
        lang={lang}
        onSelectMember={(memberId) => ws.pickMember(memberId)}
      />
    </>
  );
}

export function WorkspaceCenterColumn(props: Parameters<typeof SheetColumn>[0]) {
  return props.drawing?.mimeType === 'application/dxf' ? (
    <DxfColumn {...props} drawing={props.drawing} />
  ) : (
    <SheetColumn {...props} />
  );
}
interface SheetColumnProps {
  project: ConstructionProject | null;
  drawings: DrawingReference[];
  drawing: DrawingReference | undefined;
  ws: WorkspaceController;
  source: ReturnType<typeof useDrawingSource>;
  viewport: ReturnType<typeof useDrawingViewport>;
  proposals: ReturnType<typeof useDrawingProposals>;
  buildParts: DrawingBuildParts;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  page: number;
  zoom: number;
  setPage: (p: number) => void;
  setZoom: (z: number) => void;
  lang: SiteLanguage;
  onSelectSheet: (id: string) => void;
  onAttach: () => void;
  onReattach: (id: string) => void;
  openScheduleTick?: number;
  onViewBbs?: () => void;
}
function SheetColumnHeader({ props }: { props: SheetColumnProps }) {
  const { project, drawings, drawing, ws, source, viewport, proposals, page, zoom, lang } = props;
  return (
    <>
      {drawings.length > 0 && (
        <DrawingFiltersBar
          project={project}
          drawings={drawings}
          selectedId={drawing?.id ?? ''}
          filters={ws.filters}
          lang={lang}
          onSelectSheet={props.onSelectSheet}
          onChangeFilters={ws.setFilters}
        />
      )}
      {drawings.length > 0 && (
        <DrawingControls
          zoom={zoom}
          setZoom={props.setZoom}
          page={page}
          setPage={props.setPage}
          pages={source.pdf?.numPages ?? 0}
          fit={viewport.fit}
          lang={lang}
          markingMode={ws.markingMode}
          hasSheet={Boolean(drawing)}
          onToggleMarking={() => ws.setMarkingMode((prev) => !prev)}
          onFindParts={() => void proposals.findParts()}
          findingParts={proposals.finding || !(source.pdf || source.imageUrl)}
          onReattach={drawing ? () => props.onReattach(drawing.id) : undefined}
        />
      )}
    </>
  );
}
function SheetColumn(props: SheetColumnProps) {
  const { project, drawings, drawing, ws, source, viewport, proposals, buildParts, lang } = props;
  return (
    <div class={`${wsCss.cardPanel} ${wsCss.drawingColumn} ${wsCss.drawingPanelOrder}`}>
      <SheetColumnHeader props={props} />
      {drawings.length > 0 && (
        <DrawingStepsBar {...{ project, drawing, lang }} sheetParts={buildParts.all} />
      )}
      <DrawingProposalsBar
        proposals={proposals.proposals}
        statusMsg={proposals.statusMsg}
        storeys={project?.site?.plan?.storeys ?? 5}
        level={proposals.level}
        onLevel={proposals.setLevel}
        lang={lang}
        onAcceptOne={proposals.acceptOne}
        onAcceptKind={proposals.acceptKind}
        onRemoveOne={proposals.removeOne}
        onClearAll={proposals.clearAll}
      />
      {ws.markingMode && (
        <p class={wsCss.manualNote} role="status">
          {dwgText(ws.marking.firstCorner ? ds.firstCornerHint : ds.dragOrTapHint, lang)}
        </p>
      )}
      {!drawings.length ? (
        <div class={wsCss.uploadBox}>
          <p class={wsCss.uploadCaption}>{dwgText(ds.noDrawingFiles, lang)}</p>
          <div>
            <Button variant="primary" icon="file-plus" disabled={!project} onClick={props.onAttach}>
              {dwgText(ds.uploadBtn, lang)}
            </Button>
          </div>
        </div>
      ) : (
        <DrawingStageArea
          ws={ws}
          source={source}
          viewport={viewport}
          drawing={drawing}
          proposals={proposals}
          buildParts={buildParts}
          page={props.page}
          zoom={props.zoom}
          lang={lang}
        />
      )}
      {Boolean(props.openScheduleTick) && !source.pdf && (
        <p class={wsCss.manualNote} role="status">
          {scheduleText('noReadableSchedule', lang)}
        </p>
      )}
      <DrawingPartTools
        source={source}
        drawing={drawing}
        page={props.page}
        buildParts={buildParts}
        project={project}
        lang={lang}
        onUpdateProject={props.onUpdateProject}
        openScheduleTick={props.openScheduleTick}
        onViewBbs={props.onViewBbs}
      />
      <p class={wsCss.manualNote}>{dwgText(ds.manualNotice, lang)}</p>
    </div>
  );
}

function DrawingPartTools({
  source,
  drawing,
  page,
  buildParts,
  project,
  lang,
  onUpdateProject,
  openScheduleTick,
  onViewBbs,
}: Pick<
  Parameters<typeof WorkspaceCenterColumn>[0],
  | 'source'
  | 'drawing'
  | 'page'
  | 'buildParts'
  | 'project'
  | 'lang'
  | 'onUpdateProject'
  | 'openScheduleTick'
  | 'onViewBbs'
>) {
  return (
    <>
      {' '}
      {source.pdf && project && drawing && onUpdateProject && (
        <DrawingSchedule
          drawingId={drawing.id}
          key={[project.id, drawing.id, page].join('/')}
          pdf={source.pdf}
          page={page}
          project={project}
          update={onUpdateProject}
          lang={lang}
          openTick={openScheduleTick}
          onViewBbs={onViewBbs}
        />
      )}
      <BuildPartsPanel
        view={buildParts}
        project={project}
        lang={lang}
        onUpdateProject={onUpdateProject}
      />
      {source.pdf &&
        project &&
        drawing &&
        onUpdateProject &&
        buildParts.parts.length > 0 &&
        buildParts.level !== undefined && (
          <DrawingPlacement
            key={[
              project.id,
              drawing.id,
              page,
              buildParts.level,
              project.currentRevisionNumber,
              buildParts.all.length,
            ].join('/')}
            project={project}
            update={onUpdateProject}
            pdf={source.pdf}
            page={page}
            level={buildParts.level}
            parts={buildParts.all}
            lang={lang}
          />
        )}
      {source.pdf && project && drawing && onUpdateProject && (
        <DrawingRooms
          key={['rooms', project.id, drawing.id, page].join('/')}
          pdf={source.pdf}
          page={page}
          project={project}
          update={onUpdateProject}
          lang={lang}
        />
      )}
    </>
  );
}
