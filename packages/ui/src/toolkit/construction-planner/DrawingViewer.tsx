import type { ConstructionProject, DrawingReference, ProjectStore } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { AssignMarkModal, type NewMemberSeed } from './AssignMarkModal.tsx';
import { WorkspaceCenterColumn } from './DrawingCenterColumn.tsx';
import { EmbeddedDrawingViewer } from './DrawingWorkspaceSubpanels.tsx';
import wsCss from './drawingWorkspaceLayout.module.css';
import type { MemberInput } from './memberDraft.ts';
import { SelectedPartPanel } from './SelectedPartPanel.tsx';
import { SheetListSidebar } from './SheetListSidebar.tsx';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import { useDrawingAvailability } from './useDrawingAvailability.ts';
import { useDrawingSource } from './useDrawingSource.ts';
import { useDrawingViewport } from './useDrawingViewport.ts';
import { useDrawingWorkspace, type WorkspaceController } from './useDrawingWorkspace.ts';

interface Props {
  project: ConstructionProject | null;
  store: ProjectStore;
  mode?: 'workspace' | 'embedded';
  lang?: SiteLanguage;
  onAttach: () => void;
  onReattach: (id: string) => void;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onEditMember?: (member: MemberInput) => void;
  onViewBbs?: () => void;
  onStartNewMember?: (seed: NewMemberSeed) => void;
}

export function DrawingViewer(props: Props) {
  const { project, store, mode = 'workspace', lang = 'en', onAttach, onReattach } = props;
  const { selectedId, page, zoom, setPage, setZoom, select } = useDrawingNavigation();
  const drawings = project?.drawings ?? [];
  const drawing = drawings.find((d) => d.id === selectedId) ?? drawings[0];
  const source = useDrawingSource(project, drawing, store);
  const attachedIds = useDrawingAvailability(project, store);
  const ws = useDrawingWorkspace(project, drawing?.id, page, props.onUpdateProject);
  const viewport = useDrawingViewport(zoom, setZoom, drawing?.id, ws.markingMode);

  const selectSheet = (id: string) => {
    select(id);
    ws.resetForSheet();
  };

  if (mode === 'embedded') {
    return (
      <EmbeddedDrawingViewer
        project={project}
        drawings={drawings}
        drawing={drawing}
        source={source}
        viewport={viewport}
        page={page}
        zoom={zoom}
        setPage={setPage}
        setZoom={setZoom}
        onAttach={onAttach}
        onReattach={onReattach}
        onSelectSheet={selectSheet}
      />
    );
  }

  return (
    <section class={`${wsCss.workspaceGrid} no-print`} aria-label={dwgText(ds.title, lang)}>
      <SheetListSidebar
        project={project}
        selectedId={drawing?.id ?? ''}
        lang={lang}
        attachedIds={attachedIds}
        onSelect={selectSheet}
        onAttach={onAttach}
      />
      <WorkspaceCenterColumn
        project={project}
        drawings={drawings}
        drawing={drawing}
        ws={ws}
        source={source}
        viewport={viewport}
        page={page}
        zoom={zoom}
        setPage={setPage}
        setZoom={setZoom}
        lang={lang}
        onSelectSheet={selectSheet}
        onAttach={onAttach}
        onReattach={onReattach}
      />
      <WorkspaceRightColumn props={props} drawing={drawing} ws={ws} lang={lang} />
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
