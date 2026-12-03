import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import css from './drawingViewer.module.css';
import { clampDrawingZoom } from './drawingViewGeometry.ts';

interface Props {
  zoom: number;
  setZoom: (value: number) => void;
  page: number;
  setPage: (value: number) => void;
  pages: number;
  fit: (mode: 'width' | 'page') => void;
}
export function DrawingControls({ zoom, setZoom, page, setPage, pages, fit }: Props) {
  return (
    <div class={css.controls}>
      <button
        type="button"
        aria-label={t.zoomOut}
        disabled={zoom <= 0.1}
        onClick={() => setZoom(clampDrawingZoom(zoom - 0.25))}
      >
        −
      </button>
      <output>{Math.round(zoom * 100)}%</output>
      <button
        type="button"
        aria-label={t.zoomIn}
        disabled={zoom >= 5}
        onClick={() => setZoom(clampDrawingZoom(zoom + 0.25))}
      >
        +
      </button>
      <button type="button" onClick={() => setZoom(1)}>
        {t.resetZoom}
      </button>
      <button type="button" onClick={() => fit('width')}>
        {t.fitWidth}
      </button>
      <button type="button" onClick={() => fit('page')}>
        {t.fitPage}
      </button>
      {pages > 0 && (
        <label>
          {t.drawingPage}
          <input
            type="number"
            min="1"
            max={pages}
            value={Math.min(page, pages)}
            onChange={(e) =>
              setPage(Math.min(pages, Math.max(1, Number(e.currentTarget.value) || 1)))
            }
          />{' '}
          / {pages}
        </label>
      )}
    </div>
  );
}
