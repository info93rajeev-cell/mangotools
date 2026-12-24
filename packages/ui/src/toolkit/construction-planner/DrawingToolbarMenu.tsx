import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../../primitives/Icon.tsx';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { partTagText, partTagStrings as ps } from './drawingPartTagsStrings.ts';
import { clampDrawingZoom } from './drawingViewGeometry.ts';
import wsCss from './drawingWorkspaceLayout.module.css';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

interface PhoneToolbarProps {
  zoom: number;
  setZoom: (value: number) => void;
  page: number;
  setPage: (value: number) => void;
  pages: number;
  fit: (mode: 'width' | 'page') => void;
  lang: SiteLanguage;
  markingMode: boolean;
  hasSheet: boolean;
  onToggleMarking?: () => void;
  onFindParts?: () => void;
  findingParts?: boolean;
  onReattach?: () => void;
}

function useToolbarMenuDismiss(open: boolean, onClose: () => void) {
  const anchor = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !anchor.current?.contains(event.target)) {
        closeRef.current();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      closeRef.current();
      anchor.current?.querySelector<HTMLElement>('[aria-controls="drawing-more-menu"]')?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return anchor;
}

function ToolbarOverflowMenu({
  props,
  lbl,
  onClose,
}: {
  props: PhoneToolbarProps;
  lbl: (key: keyof typeof ds, fallbackEn: string) => string;
  onClose: () => void;
}) {
  const { lang, hasSheet, markingMode } = props;
  const run = (fn: () => void) => {
    onClose();
    fn();
  };
  return (
    <div id="drawing-more-menu" class={wsCss.phoneMenuPopover} role="menu">
      {props.onFindParts && (
        <button
          type="button"
          role="menuitem"
          class={wsCss.phoneMenuItem}
          disabled={!hasSheet || props.findingParts}
          onClick={() => run(() => props.onFindParts?.())}
        >
          <Icon name="search" />
          <span>{partTagText(ps.findBtn, lang)}</span>
        </button>
      )}
      {props.onToggleMarking && (
        <button
          type="button"
          role="menuitem"
          class={wsCss.phoneMenuItem}
          disabled={!hasSheet}
          onClick={() => run(() => props.onToggleMarking?.())}
        >
          <Icon name={markingMode ? 'x' : 'square-plus'} />
          <span>{dwgText(markingMode ? ds.cancelMarkBtn : ds.markPartBtn, lang)}</span>
        </button>
      )}
      <button
        type="button"
        role="menuitem"
        class={wsCss.phoneMenuItem}
        onClick={() => run(() => props.setZoom(1))}
      >
        <Icon name="rotate-ccw" />
        <span>
          {lbl('resetZoom', t.resetZoom)} ({Math.round(props.zoom * 100)}%)
        </span>
      </button>
      <button
        type="button"
        role="menuitem"
        class={wsCss.phoneMenuItem}
        onClick={() => run(() => props.fit('page'))}
      >
        <Icon name="maximize" />
        <span>{lbl('fitPage', t.fitPage)}</span>
      </button>
      {hasSheet && props.onReattach && (
        <button
          type="button"
          role="menuitem"
          class={wsCss.phoneMenuItem}
          onClick={() => run(() => props.onReattach?.())}
        >
          <Icon name="refresh-ccw" />
          <span>{lbl('reattachBtn', t.reattachDrawing)}</span>
        </button>
      )}
      {props.pages > 1 && (
        <p class={wsCss.phoneMenuPageNote}>
          {lbl('drawingPage', t.drawingPage)}: {Math.min(props.page, props.pages)} / {props.pages}
        </p>
      )}
    </div>
  );
}

export function PhoneDrawingToolbar(props: PhoneToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const anchorRef = useToolbarMenuDismiss(menuOpen, () => setMenuOpen(false));
  const { zoom, setZoom, page, setPage, pages, fit, lang } = props;
  const lbl = (key: keyof typeof ds, fallbackEn: string) =>
    lang === 'hi' ? dwgText(ds[key], 'hi') : fallbackEn;
  const curPage = Math.min(page, Math.max(1, pages));

  return (
    <div ref={anchorRef} class={wsCss.phoneToolbarRow}>
      {pages > 1 && (
        <>
          <button
            type="button"
            class={wsCss.phoneToolBtn}
            aria-label={dwgText(ds.prevPage, lang)}
            title={dwgText(ds.prevPage, lang)}
            disabled={curPage <= 1}
            onClick={() => setPage(Math.max(1, curPage - 1))}
          >
            <Icon name="chevron-left" />
          </button>
          <button
            type="button"
            class={wsCss.phoneToolBtn}
            aria-label={dwgText(ds.nextPage, lang)}
            title={dwgText(ds.nextPage, lang)}
            disabled={curPage >= pages}
            onClick={() => setPage(Math.min(pages, curPage + 1))}
          >
            <Icon name="chevron-right" />
          </button>
        </>
      )}
      <button
        type="button"
        class={wsCss.phoneToolBtn}
        aria-label={lbl('zoomOut', t.zoomOut)}
        title={lbl('zoomOut', t.zoomOut)}
        disabled={zoom <= 0.1}
        onClick={() => setZoom(clampDrawingZoom(zoom - 0.25))}
      >
        <span aria-hidden="true">−</span>
      </button>
      <button
        type="button"
        class={wsCss.phoneToolBtn}
        aria-label={lbl('zoomIn', t.zoomIn)}
        title={lbl('zoomIn', t.zoomIn)}
        disabled={zoom >= 5}
        onClick={() => setZoom(clampDrawingZoom(zoom + 0.25))}
      >
        <Icon name="plus" />
      </button>
      <button
        type="button"
        class={wsCss.phoneToolBtn}
        aria-label={lbl('fitWidth', t.fitWidth)}
        title={lbl('fitWidth', t.fitWidth)}
        onClick={() => fit('width')}
      >
        <Icon name="arrow-left-right" />
      </button>
      <button
        type="button"
        class={wsCss.phoneToolBtn}
        aria-label={dwgText(ds.moreTools, lang)}
        title={dwgText(ds.moreTools, lang)}
        aria-expanded={menuOpen}
        aria-controls="drawing-more-menu"
        aria-haspopup="menu"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        <Icon name="more-vertical" />
      </button>
      {menuOpen && (
        <ToolbarOverflowMenu props={props} lbl={lbl} onClose={() => setMenuOpen(false)} />
      )}
    </div>
  );
}
