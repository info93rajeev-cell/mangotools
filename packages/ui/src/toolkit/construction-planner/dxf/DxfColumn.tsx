import type { DrawingReference } from '@mangotools/runtime';
import type { WorkspaceCenterColumn } from '../DrawingCenterColumn.tsx';
import { DrawingFiltersBar } from '../DrawingWorkspaceSubpanels.tsx';
import wsCss from '../drawingWorkspaceLayout.module.css';
import { RoomWork } from '../model/RoomWork.tsx';
import { DxfPanel } from './DxfPanel.tsx';
export function DxfColumn({
  project,
  drawings,
  drawing,
  source,
  ws,
  lang,
  onSelectSheet,
  onReattach,
  onUpdateProject,
}: Parameters<typeof WorkspaceCenterColumn>[0] & { drawing: DrawingReference }) {
  return (
    <div class={[wsCss.cardPanel, wsCss.drawingColumn, wsCss.drawingPanelOrder].join(' ')}>
      <DrawingFiltersBar
        project={project}
        drawings={drawings}
        selectedId={drawing.id}
        filters={ws.filters}
        lang={lang}
        onSelectSheet={onSelectSheet}
        onChangeFilters={ws.setFilters}
      />
      <DxfPanel
        key={[project?.id, drawing.id, drawing.uploadedAt].join('/')}
        text={source.dxf ?? ''}
        sheet={drawing.id}
        model={project?.buildModel}
        update={onUpdateProject}
        lang={lang}
        error={source.error}
        onAttach={() => onReattach(drawing.id)}
      />
      {project && onUpdateProject ? (
        <RoomWork
          model={project.buildModel}
          update={onUpdateProject}
          storeys={project.site?.plan?.storeys}
          lang={lang}
        />
      ) : null}
    </div>
  );
}
