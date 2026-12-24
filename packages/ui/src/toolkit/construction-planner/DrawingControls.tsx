import { Icon } from '../../primitives/Icon.tsx';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { PhoneDrawingToolbar } from './DrawingToolbarMenu.tsx';
import { partTagText, partTagStrings as ps } from './drawingPartTagsStrings.ts';
import css from './drawingViewer.module.css';
import { clampDrawingZoom } from './drawingViewGeometry.ts';
import wsCss from './drawingWorkspaceLayout.module.css';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

interface Props {
  zoom: number;
  setZoom: (value: number) => void;
  page: number;
  setPage: (value: number) => void;
  pages: number;
  fit: (mode: 'width' | 'page') => void;
  lang?: SiteLanguage;
  embedded?: boolean;
  markingMode?: boolean;
  hasSheet?: boolean;
  onToggleMarking?: () => void;
  onFindParts?: () => void;
  findingParts?: boolean;
  onReattach?: () => void;
}

function EmbeddedDrawingControls({ zoom, setZoom, page, setPage, pages, fit }: Props) {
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

function ZoomIconGroup({
  zoom,
  setZoom,
  fit,
  hasSheet,
  onReattach,
  lbl,
}: {
  zoom: number;
  setZoom: (value: number) => void;
  fit: (mode: 'width' | 'page') => void;
  hasSheet: boolean;
  onReattach?: () => void;
  lbl: (key: keyof typeof ds, fallbackEn: string) => string;
}) {
  return (
    <div class={wsCss.toolbarGroup}>
      <button
        type="button"
        class={wsCss.iconToolBtn}
        aria-label={lbl('zoomOut', t.zoomOut)}
        title={lbl('zoomOut', t.zoomOut)}
        disabled={zoom <= 0.1}
        onClick={() => setZoom(clampDrawingZoom(zoom - 0.25))}
      >
        <span aria-hidden="true">−</span>
      </button>
      <output class={wsCss.zoomOutput}>{Math.round(zoom * 100)}%</output>
      <button
        type="button"
        class={wsCss.iconToolBtn}
        aria-label={lbl('zoomIn', t.zoomIn)}
        title={lbl('zoomIn', t.zoomIn)}
        disabled={zoom >= 5}
        onClick={() => setZoom(clampDrawingZoom(zoom + 0.25))}
      >
        <Icon name="plus" />
      </button>
      <button
        type="button"
        class={wsCss.iconToolBtn}
        aria-label={lbl('resetZoom', t.resetZoom)}
        title={lbl('resetZoom', t.resetZoom)}
        onClick={() => setZoom(1)}
      >
        <Icon name="rotate-ccw" />
      </button>
      <button
        type="button"
        class={wsCss.iconToolBtn}
        aria-label={lbl('fitWidth', t.fitWidth)}
        title={lbl('fitWidth', t.fitWidth)}
        onClick={() => fit('width')}
      >
        <Icon name="arrow-left-right" />
      </button>
      <button
        type="button"
        class={wsCss.iconToolBtn}
        aria-label={lbl('fitPage', t.fitPage)}
        title={lbl('fitPage', t.fitPage)}
        onClick={() => fit('page')}
      >
        <Icon name="maximize" />
      </button>
      {hasSheet && onReattach && (
        <button
          type="button"
          class={wsCss.iconToolBtn}
          aria-label={lbl('reattachBtn', t.reattachDrawing)}
          title={lbl('reattachBtn', t.reattachDrawing)}
          onClick={onReattach}
        >
          <Icon name="refresh-ccw" />
        </button>
      )}
    </div>
  );
}

export function DrawingControls(props: Props) {
  const { lang = 'en', embedded = false, markingMode = false, hasSheet = false } = props;
  if (embedded) return <EmbeddedDrawingControls {...props} />;
  const lbl = (key: keyof typeof ds, fallbackEn: string) =>
    lang === 'hi' ? dwgText(ds[key], 'hi') : fallbackEn;

  return (
    <>
      <div class={`${wsCss.toolbarBar} ${wsCss.desktopToolbar}`}>
        <div class={wsCss.toolbarGroup}>
          {props.onFindParts && (
            <button
              type="button"
              class={wsCss.markToggleBtn}
              disabled={!hasSheet || props.findingParts}
              onClick={props.onFindParts}
            >
              <Icon name="search" />
              <span>{partTagText(ps.findBtn, lang)}</span>
            </button>
          )}
          {props.onToggleMarking && (
            <button
              type="button"
              class={wsCss.markToggleBtn}
              aria-pressed={markingMode}
              disabled={!hasSheet}
              onClick={props.onToggleMarking}
            >
              <Icon name={markingMode ? 'x' : 'square-plus'} />
              <span>{dwgText(markingMode ? ds.cancelMarkBtn : ds.markPartBtn, lang)}</span>
            </button>
          )}
        </div>
        <ZoomIconGroup
          zoom={props.zoom}
          setZoom={props.setZoom}
          fit={props.fit}
          hasSheet={hasSheet}
          onReattach={props.onReattach}
          lbl={lbl}
        />
        <div class={wsCss.toolbarGroup}>
          {props.pages > 1 && (
            <label class={wsCss.toolbarGroup} style={{ fontSize: '0.8125rem' }}>
              <span>{lbl('drawingPage', t.drawingPage)}</span>
              <input
                type="number"
                class={wsCss.pageInput}
                min="1"
                max={props.pages}
                value={Math.min(props.page, props.pages)}
                onChange={(e) =>
                  props.setPage(
                    Math.min(props.pages, Math.max(1, Number(e.currentTarget.value) || 1)),
                  )
                }
              />
              <span>/ {props.pages}</span>
            </label>
          )}
        </div>
      </div>
      <div class={wsCss.phoneToolbar}>
        <PhoneDrawingToolbar
          zoom={props.zoom}
          setZoom={props.setZoom}
          page={props.page}
          setPage={props.setPage}
          pages={props.pages}
          fit={props.fit}
          lang={lang}
          markingMode={markingMode}
          hasSheet={hasSheet}
          onToggleMarking={props.onToggleMarking}
          onFindParts={props.onFindParts}
          findingParts={props.findingParts}
          onReattach={props.onReattach}
        />
      </div>
    </>
  );
}
