import type { ConstructionProject, ProjectStore } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';

export function useDrawingAvailability(project: ConstructionProject | null, store: ProjectStore) {
  const [state, setState] = useState({ projectId: '', ids: new Set<string>() });
  useEffect(() => {
    let active = true;
    if (!project) return;
    void Promise.all(
      project.drawings.map(async (drawing) => {
        const bytes = await store.getDrawing(project.id, drawing.id);
        return (bytes instanceof Blob ? bytes.size : bytes?.byteLength) ? drawing.id : null;
      }),
    )
      .then((ids) => {
        if (active)
          setState({
            projectId: project.id,
            ids: new Set(ids.filter((id): id is string => id !== null)),
          });
      })
      .catch(() => {
        if (active) setState({ projectId: project.id, ids: new Set() });
      });
    return () => {
      active = false;
    };
  }, [project?.id, project?.drawings, store]);
  return state.projectId === project?.id ? state.ids : new Set<string>();
}
