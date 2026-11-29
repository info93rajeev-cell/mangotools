import type { ConstructionProject, ProjectStore } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { DrawingPdfCanvas } from './DrawingPdfCanvas.tsx';
import css from './drawingViewer.module.css';
import { useDrawingSource } from './useDrawingSource.ts';

interface Props {
  project: ConstructionProject | null;
  store: ProjectStore;
  onAttach: () => void;
  onReattach: (id: string) => void;
}
export function DrawingViewer({ project, store, onAttach, onReattach }: Props) {
  const { selectedId, page, zoom, setPage, setZoom, select } = useDrawingNavigation();
  const drawings = project?.drawings ?? [];
  const drawing = drawings.find((d) => d.id === selectedId) ?? drawings[0];
  const source = useDrawingSource(project, drawing, store);
  return (
    <section class={css.viewer} aria-labelledby="drawing-viewer-title">
      <h2 id="drawing-viewer-title">{t.tabDrawings}</h2>
      <p>{t.manualDrawingNotice}</p>
      <button type="button" disabled={!project} onClick={onAttach}>
        {t.uploadDrawingsBtn}
      </button>
      {!drawings.length ? (
        <p>{t.noDrawingFiles}</p>
      ) : (
        <>
          <SheetSelect drawings={drawings} selected={drawing?.id ?? ''} onSelect={select} />
          <p>
            {drawing?.fileName} · {project?.overview?.sitePortion}
          </p>
          {drawing && (
            <button type="button" onClick={() => onReattach(drawing.id)}>
              {t.reattachDrawing}
            </button>
          )}
          <div class={css.controls}>
            <button
              type="button"
              aria-label={t.zoomOut}
              disabled={zoom <= 0.5}
              onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
            >
              −
            </button>
            <output>{Math.round(zoom * 100)}%</output>
            <button
              type="button"
              aria-label={t.zoomIn}
              disabled={zoom >= 2.5}
              onClick={() => setZoom(Math.min(2.5, zoom + 0.25))}
            >
              +
            </button>
            <button type="button" onClick={() => setZoom(1)}>
              {t.resetZoom}
            </button>
            {source.pdf && (
              <label>
                {t.drawingPage}
                <input
                  type="number"
                  min="1"
                  max={source.pdf.numPages}
                  value={Math.min(page, source.pdf.numPages)}
                  onChange={(e) =>
                    setPage(
                      Math.min(
                        source.pdf?.numPages ?? 1,
                        Math.max(1, Number(e.currentTarget.value) || 1),
                      ),
                    )
                  }
                />{' '}
                / {source.pdf.numPages}
              </label>
            )}
          </div>
          {source.loading && <p role="status">{t.loadingDrawing}</p>}
          {source.error && <p role="alert">{source.error}</p>}
          <section
            class={css.canvas}
            aria-label={t.drawingViewport}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need to pan the drawing viewport.
            tabIndex={0}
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
                alt={drawing?.title ?? drawing?.fileName ?? t.sheetTitle}
                style={{ width: `${850 * zoom}px`, maxWidth: 'none' }}
                onError={() => source.setError(t.drawingRenderFailed)}
              />
            )}
          </section>
        </>
      )}
    </section>
  );
}
function useDrawingNavigation() {
  const [selectedId, setSelectedId] = useState('');
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  return {
    selectedId,
    page,
    zoom,
    setPage,
    setZoom,
    select: (id: string) => {
      setSelectedId(id);
      setPage(1);
      setZoom(1);
    },
  };
}
function SheetSelect({
  drawings,
  selected,
  onSelect,
}: {
  drawings: ConstructionProject['drawings'];
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <label>
      {t.selectSheet}
      <select value={selected} onChange={(e) => onSelect(e.currentTarget.value)}>
        {drawings.map((d) => (
          <option key={d.id} value={d.id}>
            {d.sheetNumber} {d.title ?? d.fileName} · {d.revision}
          </option>
        ))}
      </select>
    </label>
  );
}
