import type { ConstructionProject, DrawingReference } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { DrawingControls } from './DrawingControls.tsx';
import type { RenderedMarkItem } from './DrawingMarkOverlay.tsx';
import { DrawingPdfCanvas } from './DrawingPdfCanvas.tsx';
import { distinctFloorKeys, memberTypeLabel, type SheetMarkFilters } from './drawingLinkHelpers.ts';
import css from './drawingViewer.module.css';
import wsCss from './drawingWorkspaceLayout.module.css';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { MemberType } from './types.ts';
import type { useDrawingSource } from './useDrawingSource.ts';
import type { useDrawingViewport } from './useDrawingViewport.ts';

function floorOptionLabel(key: string, lang: SiteLanguage): string {
  if (key === '0') return dwgText(ds.floorFoundation, lang);
  if (key === 'unassigned') return dwgText(ds.floorUnassigned, lang);
  return `${dwgText(ds.floorUpperPrefix, lang)} ${key}`;
}

export function DrawingFiltersBar({
  project,
  drawings,
  selectedId,
  filters,
  lang,
  onSelectSheet,
  onChangeFilters,
}: {
  project: ConstructionProject | null;
  drawings: DrawingReference[];
  selectedId: string;
  filters: SheetMarkFilters;
  lang: SiteLanguage;
  onSelectSheet: (id: string) => void;
  onChangeFilters: (next: SheetMarkFilters) => void;
}) {
  const floorKeys = distinctFloorKeys(project);
  const [open, setOpen] = useState(false);
  return (
    <div class={`${wsCss.filtersRow} ${open ? wsCss.filtersOpen : ''}`}>
      <select
        aria-label={lang === 'hi' ? dwgText(ds.selectSheetLabel, 'hi') : t.selectSheet}
        class={wsCss.filterSelect}
        value={selectedId}
        onChange={(e) => onSelectSheet(e.currentTarget.value)}
      >
        {drawings.map((d) => (
          <option key={d.id} value={d.id}>
            {d.sheetNumber ? `${d.sheetNumber} ` : ''}
            {d.title ?? d.fileName}
          </option>
        ))}
      </select>
      <button
        type="button"
        class={wsCss.filterToggle}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {dwgText(ds.filterBtn, lang)}
      </button>
      <select
        aria-label={dwgText(ds.filterFloor, lang)}
        class={`${wsCss.filterSelect} ${wsCss.filterExtra}`}
        value={filters.floor}
        onChange={(e) => onChangeFilters({ ...filters, floor: e.currentTarget.value })}
      >
        <option value="all">
          {dwgText(ds.filterFloor, lang)}: {dwgText(ds.filterAll, lang)}
        </option>
        {floorKeys.map((key) => (
          <option key={key} value={key}>
            {floorOptionLabel(key, lang)}
          </option>
        ))}
      </select>
      <select
        aria-label={dwgText(ds.filterType, lang)}
        class={`${wsCss.filterSelect} ${wsCss.filterExtra}`}
        value={filters.type}
        onChange={(e) => onChangeFilters({ ...filters, type: e.currentTarget.value })}
      >
        <option value="all">
          {dwgText(ds.filterType, lang)}: {dwgText(ds.filterAll, lang)}
        </option>
        {(['footing', 'column', 'beam', 'slab'] as MemberType[]).map((type) => (
          <option key={type} value={type}>
            {memberTypeLabel(type, lang)}
          </option>
        ))}
      </select>
      <select
        aria-label={dwgText(ds.filterState, lang)}
        class={`${wsCss.filterSelect} ${wsCss.filterExtra}`}
        value={filters.state}
        onChange={(e) => onChangeFilters({ ...filters, state: e.currentTarget.value })}
      >
        <option value="all">
          {dwgText(ds.filterState, lang)}: {dwgText(ds.filterAll, lang)}
        </option>
        <option value="done">{dwgText(ds.stateDone, lang)}</option>
        <option value="in-progress">{dwgText(ds.stateActive, lang)}</option>
        <option value="remaining">{dwgText(ds.stateRemaining, lang)}</option>
      </select>
    </div>
  );
}

export function KeyboardMarksStrip({
  marks,
  selectedMemberId,
  lang,
  onSelectMember,
}: {
  marks: RenderedMarkItem[];
  selectedMemberId: string | null;
  lang: SiteLanguage;
  onSelectMember: (memberId: string) => void;
}) {
  const uniqueMembers: RenderedMarkItem[] = [];
  const seen = new Set<string>();
  for (const item of marks) {
    if (!seen.has(item.memberId)) {
      seen.add(item.memberId);
      uniqueMembers.push(item);
    }
  }
  return (
    <div class={wsCss.keyboardChipsRow}>
      <span class={wsCss.keyboardLabel}>{dwgText(ds.keyboardMarkList, lang)}:</span>
      {uniqueMembers.length === 0 ? (
        <span class={wsCss.manualNote}>{dwgText(ds.keyboardNoMarks, lang)}</span>
      ) : (
        uniqueMembers.map((item) => (
          <button
            key={item.key}
            type="button"
            class={wsCss.keyboardChip}
            aria-pressed={item.memberId === selectedMemberId}
            onClick={() => onSelectMember(item.memberId)}
          >
            {item.fullLabel}
          </button>
        ))
      )}
    </div>
  );
}

export function EmbeddedDrawingViewer({
  project,
  drawings,
  drawing,
  source,
  viewport,
  page,
  zoom,
  setPage,
  setZoom,
  onAttach,
  onReattach,
  onSelectSheet,
}: {
  project: ConstructionProject | null;
  drawings: DrawingReference[];
  drawing: DrawingReference | undefined;
  source: ReturnType<typeof useDrawingSource>;
  viewport: ReturnType<typeof useDrawingViewport>;
  page: number;
  zoom: number;
  setPage: (p: number) => void;
  setZoom: (z: number) => void;
  onAttach: () => void;
  onReattach: (id: string) => void;
  onSelectSheet: (id: string) => void;
}) {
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
          <label>
            {t.selectSheet}
            <select
              value={drawing?.id ?? ''}
              onChange={(e) => onSelectSheet(e.currentTarget.value)}
            >
              {drawings.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.sheetNumber} {d.title ?? d.fileName} · {d.revision}
                </option>
              ))}
            </select>
          </label>
          <p>
            {drawing?.fileName} · {project?.overview?.sitePortion}
          </p>
          {drawing && (
            <button type="button" onClick={() => onReattach(drawing.id)}>
              {t.reattachDrawing}
            </button>
          )}
          <DrawingControls
            embedded
            zoom={zoom}
            setZoom={setZoom}
            page={page}
            setPage={setPage}
            pages={source.pdf?.numPages ?? 0}
            fit={viewport.fit}
          />
          {source.loading && <p role="status">{t.loadingDrawing}</p>}
          {source.error && <p role="alert">{source.error}</p>}
          <p>{t.drawingGestures}</p>
          <section
            ref={viewport.ref}
            onPointerDown={viewport.onPointerDown}
            onPointerMove={viewport.onPointerMove}
            onPointerUp={viewport.onPointerUp}
            onLostPointerCapture={viewport.onLostPointerCapture}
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
                draggable={false}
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
