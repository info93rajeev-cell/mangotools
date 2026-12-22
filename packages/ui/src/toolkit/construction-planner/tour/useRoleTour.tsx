import type { SiteRole } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import type { RoleTourProps } from './RoleTour.tsx';
import { hasSeenTour, markTourSeen } from './tourState.ts';

type TourView = (props: RoleTourProps) => preact.JSX.Element;

/** Opens the guide once for each role. The menu can open it again at any time. */
export function useRoleTour() {
  const [role, setRole] = useState<SiteRole | null>(null);
  return {
    role,
    show: setRole,
    showOnce: (next: SiteRole) => {
      if (!hasSeenTour(next)) setRole(next);
    },
    close: () => {
      if (role) markTourSeen(role);
      setRole(null);
    },
  };
}

/** Loads the drawings only when the guide is opened. */
export function RoleTourHost({
  tour,
  lang,
}: {
  tour: ReturnType<typeof useRoleTour>;
  lang: SiteLanguage;
}) {
  const [View, setView] = useState<TourView | null>(null);
  useEffect(() => {
    if (!tour.role || View) return;
    let alive = true;
    void import('./RoleTour.tsx')
      .then((mod) => {
        if (alive) setView(() => mod.RoleTour);
      })
      // A guide that cannot load must never stand in the way of the work.
      .catch(() => alive && tour.close());
    return () => {
      alive = false;
    };
  }, [tour.role]);
  if (!tour.role || !View) return null;
  return <View key={tour.role} role={tour.role} lang={lang} onClose={tour.close} />;
}
