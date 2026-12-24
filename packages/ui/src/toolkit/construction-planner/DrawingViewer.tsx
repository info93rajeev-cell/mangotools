import type { ConstructionProject, DrawingReference, ProjectStore } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { AssignMarkModal, type NewMemberSeed } from './AssignMarkModal.tsx';
import { useDrawingBuildParts } from './DrawingBuildParts.tsx';
import { WorkspaceCenterColumn } from './DrawingCenterColumn.tsx';
import { EmbeddedDrawingViewer } from './DrawingWorkspaceSubpanels.tsx';
import wsCss from './drawingWorkspaceLayout.module.css';
import type { MemberInput } from './memberDraft.ts';
import { SelectedPartPanel } from './SelectedPartPanel.tsx';
import { SheetListSidebar } from './SheetListSidebar.tsx';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import { useDrawingAvailability } from './useDrawingAvailability.ts';
import { useDrawingProposals } from './useDrawingProposals.ts';
import { useDrawingSource } from './useDrawingSource.ts';
import { useDrawingViewport } from './useDrawingViewport.ts';
import { useDrawingWorkspace, type WorkspaceController } from './useDrawingWorkspace.ts';
import type { FocusedDrawingTarget } from './usePlannerControls.ts';

interface Props {
  project: ConstructionProject | null;
  store: ProjectStore;
  mode?: 'workspace' | 'embedded';
  lang?: SiteLanguage;
  focusedDrawing?: FocusedDrawingTarget | null;
  onClearFocusedDrawing?: () => void;
  onAttach: () => void;
  onReattach: (id: string) => void;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onEditMember?: (member: MemberInput) => void;
  onViewBbs?: () => void;
  onStartNewMember?: (seed: NewMemberSeed) => void;
  openScheduleTick?: number;
}

function useFocusedDrawingTarget(
  focusedDrawing: FocusedDrawingTarget | null | undefined,
  onClearFocusedDrawing: (() => void) | undefined,
  select: (id: string) => void,
  resetForSheet: (memberId: string | null) => void,
) {
  useEffect(() => {
    if (!focusedDrawing) return;
    select(focusedDrawing.drawingId);
    resetForSheet(focusedDrawing.memberId ?? null);
    onClearFocusedDrawing?.();
  }, [focusedDrawing, onClearFocusedDrawing, resetForSheet, select]);
}

function useDrawingViewerController(props: Props) {
  const { project, store, lang = 'en' } = props;
  const nav = useDrawingNavigation();
  const drawings = project?.drawings ?? [];
  const drawing = drawings.find((d) => d.id === nav.selectedId) ?? drawings[0];
  const source = useDrawingSource(project, drawing, store);
  const attachedIds = useDrawingAvailability(project, store);
  const ws = useDrawingWorkspace(project, drawing?.id, nav.page, props.onUpdateProject);
  const proposals = useDrawingProposals({
    drawingId: drawing?.id,
    sheetNumber: drawing?.sheetNumber,
    page: nav.page,
    pdf: source.pdf,
    imageUrl: source.imageUrl,
    lang,
    onUpdateProject: props.onUpdateProject,
  });
  const buildParts = useDrawingBuildParts(project, drawing?.id, nav.page);
  const viewport = useDrawingViewport(nav.zoom, nav.setZoom, drawing?.id, ws.markingMode);
  useFocusedDrawingTarget(
    props.focusedDrawing,
    props.onClearFocusedDrawing,
    nav.select,
    ws.resetForSheet,
  );
  const selectSheet = (id: string) => {
    nav.select(id);
    ws.resetForSheet(null);
  };
  return {
    nav,
    drawings,
    drawing,
    source,
    attachedIds,
    ws,
    proposals,
    buildParts,
    viewport,
    selectSheet,
  };
}

export function DrawingViewer(props: Props) {
  const { project, mode = 'workspace', lang = 'en', onAttach, onReattach } = props;
  const c = useDrawingViewerController(props);
  if (mode === 'embedded') {
    return (
      <EmbeddedDrawingViewer
        project={project}
        drawings={c.drawings}
        drawing={c.drawing}
        source={c.source}
        viewport={c.viewport}
        page={c.nav.page}
        zoom={c.nav.zoom}
        setPage={c.nav.setPage}
        setZoom={c.nav.setZoom}
        onAttach={onAttach}
        onReattach={onReattach}
        onSelectSheet={c.selectSheet}
      />
    );
  }
  return (
    <section class={`${wsCss.workspaceGrid} no-print`} aria-label={dwgText(ds.title, lang)}>
      <h2 class={wsCss.tabTitle}>{dwgText(ds.tabTitle, lang)}</h2>
      <SheetListSidebar
        project={project}
        selectedId={c.drawing?.id ?? ''}
        lang={lang}
        attachedIds={c.attachedIds}
        onSelect={c.selectSheet}
        onAttach={onAttach}
      />
      <WorkspaceCenterColumn
        project={project}
        drawings={c.drawings}
        drawing={c.drawing}
        ws={c.ws}
        source={c.source}
        viewport={c.viewport}
        proposals={c.proposals}
        buildParts={c.buildParts}
        onUpdateProject={props.onUpdateProject}
        page={c.nav.page}
        zoom={c.nav.zoom}
        setPage={c.nav.setPage}
        setZoom={c.nav.setZoom}
        lang={lang}
        onSelectSheet={c.selectSheet}
        onAttach={onAttach}
        onReattach={onReattach}
        openScheduleTick={props.openScheduleTick}
        onViewBbs={props.onViewBbs}
      />
      <WorkspaceRightColumn props={props} drawing={c.drawing} ws={c.ws} lang={lang} />
    </section>
  );
}

function WorkspaceRightColumn({
  props,
  ws,
  lang,
}: {
  props: Props;
  drawing: DrawingReference | undefined;
  ws: WorkspaceController;
  lang: SiteLanguage;
}) {
  return (
    <>
      <MobileSelectedBar
        label={
          ws.selectedMember ? `${ws.selectedMember.label} · ${ws.selectedMember.count.value}` : ''
        }
        lang={lang}
        onOpen={() => ws.setMobileSheetOpen(true)}
      />
      <SelectedPartPanel
        project={props.project}
        member={ws.selectedMember}
        link={ws.selectedLink}
        progressResult={ws.progressResult}
        lang={lang}
        mobileSheetOpen={ws.mobileSheetOpen}
        onCloseMobileSheet={() => ws.setMobileSheetOpen(false)}
        onEditMember={(member) => {
          ws.setMobileSheetOpen(false);
          props.onEditMember?.(member);
        }}
        onViewBbs={() => {
          ws.setMobileSheetOpen(false);
          props.onViewBbs?.();
        }}
        onLogDone={ws.logDone}
        onUndoDone={ws.undoDone}
      />
      <AssignMarkModal
        mark={ws.pendingBox}
        members={ws.members}
        stages={props.project?.site?.stages ?? []}
        lang={lang}
        onClose={() => ws.setPendingBox(null)}
        onAssignExisting={ws.assignExisting}
        onStartNewMember={(seed) => {
          ws.setPendingBox(null);
          props.onStartNewMember?.(seed);
        }}
      />
    </>
  );
}

function MobileSelectedBar({
  label,
  lang,
  onOpen,
}: {
  label: string;
  lang: SiteLanguage;
  onOpen: () => void;
}) {
  return (
    <div class={`${wsCss.cardPanel} ${wsCss.mobilePartBar}`}>
      <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
        {label || dwgText(ds.tapPartPrompt, lang)}
      </span>
      {label && (
        <Button variant="secondary" icon="box" onClick={onOpen}>
          {dwgText(ds.openSelectedSheetBtn, lang)}
        </Button>
      )}
    </div>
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
