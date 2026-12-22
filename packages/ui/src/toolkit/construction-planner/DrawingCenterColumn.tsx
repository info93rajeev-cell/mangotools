import type { ConstructionProject, DrawingReference } from '@mangotools/runtime';
import { Button } from '../../primitives/Button.tsx';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { DrawingControls } from './DrawingControls.tsx';
import { DrawingMarkOverlay } from './DrawingMarkOverlay.tsx';
import { DrawingPdfCanvas } from './DrawingPdfCanvas.tsx';
import { DrawingProposalsBar, DrawingProposalsOverlay } from './DrawingProposalsOverlay.tsx';
import { DrawingFiltersBar, KeyboardMarksStrip } from './DrawingWorkspaceSubpanels.tsx';
import wsCss from './drawingWorkspaceLayout.module.css';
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
  page,
  zoom,
  lang,
}: {
  ws: WorkspaceController;
  source: ReturnType<typeof useDrawingSource>;
  viewport: ReturnType<typeof useDrawingViewport>;
  drawing: DrawingReference | undefined;
  proposals: ReturnType<typeof useDrawingProposals>;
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
              style={{ width: `${850 * zoom}px`, maxWidth: 'none' }}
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

export function WorkspaceCenterColumn({
  project,
  drawings,
  drawing,
  ws,
  source,
  viewport,
  proposals,
  page,
  zoom,
  setPage,
  setZoom,
  lang,
  onSelectSheet,
  onAttach,
  onReattach,
}: {
  project: ConstructionProject | null;
  drawings: DrawingReference[];
  drawing: DrawingReference | undefined;
  ws: WorkspaceController;
  source: ReturnType<typeof useDrawingSource>;
  viewport: ReturnType<typeof useDrawingViewport>;
  proposals: ReturnType<typeof useDrawingProposals>;
  page: number;
  zoom: number;
  setPage: (p: number) => void;
  setZoom: (z: number) => void;
  lang: SiteLanguage;
  onSelectSheet: (id: string) => void;
  onAttach: () => void;
  onReattach: (id: string) => void;
}) {
  return (
    <div class={`${wsCss.cardPanel} ${wsCss.drawingColumn} ${wsCss.drawingPanelOrder}`}>
      {drawings.length > 0 && (
        <DrawingFiltersBar
          project={project}
          drawings={drawings}
          selectedId={drawing?.id ?? ''}
          filters={ws.filters}
          lang={lang}
          onSelectSheet={onSelectSheet}
          onChangeFilters={ws.setFilters}
        />
      )}
      <DrawingControls
        zoom={zoom}
        setZoom={setZoom}
        page={page}
        setPage={setPage}
        pages={source.pdf?.numPages ?? 0}
        fit={viewport.fit}
        lang={lang}
        markingMode={ws.markingMode}
        hasSheet={Boolean(drawing)}
        onToggleMarking={() => ws.setMarkingMode((prev) => !prev)}
        onFindParts={() => void proposals.findParts()}
        findingParts={proposals.finding}
        onReattach={drawing ? () => onReattach(drawing.id) : undefined}
      />
      <DrawingProposalsBar
        proposals={proposals.proposals}
        statusMsg={proposals.statusMsg}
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
            <Button variant="primary" icon="file-plus" disabled={!project} onClick={onAttach}>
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
          page={page}
          zoom={zoom}
          lang={lang}
        />
      )}
      <p class={wsCss.manualNote}>{dwgText(ds.manualNotice, lang)}</p>
    </div>
  );
}
