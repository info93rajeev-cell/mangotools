import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { type BackLayer, backStack } from './backStack.ts';
import type { WorkspaceTab } from './types.ts';

/**
 * Lets the phone's back button close something that is open.
 *
 *   useBackLayer(formOpen, () => setFormOpen(false));
 *
 * Windows made with usePlannerDialog have it already. For steps give the number of the step:
 * each back press calls `onBack` once.
 */
export function useBackLayer(open: boolean | number, onBack: () => void) {
  const count = Number(open);
  const latest = useRef(onBack);
  latest.current = onBack;
  const own = useRef<BackLayer[]>([]);
  useLayoutEffect(() => {
    const stack = backStack();
    own.current = own.current.filter((layer) => stack.has(layer));
    while (own.current.length < count) {
      const layer = { close: () => latest.current() };
      own.current.push(layer);
      stack.add(layer);
    }
    for (const layer of own.current.splice(count)) stack.remove(layer);
  }, [count]);
  useLayoutEffect(
    () => () => {
      for (const layer of own.current.splice(0)) backStack().remove(layer);
    },
    [],
  );
}

/** The open tab, with the tabs before it kept for the back button. */
export function useTabHistory(first: WorkspaceTab) {
  const [activeTab, show] = useState<WorkspaceTab>(first);
  useEffect(() => {
    const stack = backStack();
    stack.onTab = (tab) => show(tab as WorkspaceTab);
    const popped = (event: PopStateEvent) => stack.popped(event.state);
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
  }, []);
  return {
    activeTab,
    setActiveTab: (tab: WorkspaceTab) => {
      backStack().openTab(tab);
      show(tab);
    },
    /** For another project or role. The tabs before it are forgotten. */
    resetTab: (tab: WorkspaceTab, projectId?: string) => {
      backStack().reset(tab, projectId);
      show(tab);
    },
    /** After a reload: the same tab again. False when there is nothing to go back to. */
    restoreTab: (projectId: string): boolean => {
      const tab = backStack().restore(projectId);
      if (tab) show(tab as WorkspaceTab);
      return tab !== null;
    },
  };
}
