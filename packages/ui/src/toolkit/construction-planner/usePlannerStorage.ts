import {
  type ConstructionProject,
  type ConstructionProjectSummary,
  createIndexedDbProjectStore,
  type ProjectStore,
} from '@mangotools/runtime';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { type PlannerSaveState, PlannerSession } from './plannerSession.ts';
import { projectActions } from './projectActions.ts';

const ACTIVE_KEY = 'construction-active-project';
function activeId() {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}
function remember(id: string) {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    /* Optional preference only. */
  }
}

export function usePlannerStorage() {
  const [project, setProject] = useState<ConstructionProject | null>(null);
  const [saveStatus, setStatus] = useState<PlannerSaveState>('saved');
  const [error, setError] = useState('');
  const [projects, setProjects] = useState<ConstructionProjectSummary[]>([]);
  const session = useMemo(
    () =>
      new PlannerSession(createIndexedDbProjectStore(), (p, status, message) => {
        setProject(p);
        setStatus(status);
        setError(message);
        if (p && status === 'saved') remember(p.id);
      }),
    [],
  );
  const store: ProjectStore = session.store;
  const refresh = async () => setProjects(await store.listProjects());
  useEffect(() => {
    let disposed = false;
    void store
      .listProjects()
      .then(async (items) => {
        if (disposed) return;
        setProjects(items);
        const id = items.find((item) => item.id === activeId())?.id ?? items[0]?.id;
        if (id) await session.open(id);
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'Storage unavailable');
        setStatus('unavailable');
      });
    return () => {
      disposed = true;
    };
  }, [session, store]);
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState === 'visible') void session.catchUp().catch(() => {});
    };
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('focus', onShow);
    return () => {
      document.removeEventListener('visibilitychange', onShow);
      window.removeEventListener('focus', onShow);
    };
  }, [session]);
  useEffect(() => {
    if (!project) return;
    void store
      .listProjects()
      .then(setProjects)
      .catch(() => {});
  }, [store, project]);

  return {
    project,
    saveStatus,
    error,
    setError,
    projects,
    store,
    session,
    isStorageAvailable: store.isAvailable && saveStatus !== 'unavailable',
    ...projectActions(session, refresh),
    updateProject: (change: (p: ConstructionProject) => ConstructionProject) =>
      session.update(change),
  };
}
