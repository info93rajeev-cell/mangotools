import type { ConstructionProject } from '@mangotools/runtime';
import { useEffect, useRef, useState } from 'preact/hooks';
import { formatBackupSize } from './backupPresentation.ts';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';

export function useBackupSize(
  open: boolean,
  include: boolean,
  project: ConstructionProject | null,
  exporter: (include: boolean) => Promise<string>,
) {
  const exportRef = useRef(exporter);
  exportRef.current = exporter;
  const [label, setLabel] = useState(t.backupSizing as string);
  useEffect(() => {
    let active = true;
    if (!open || !project) return;
    setLabel(t.backupSizing);
    void exportRef
      .current(include)
      .then((json) => {
        if (active) setLabel(`${t.backupSize}: ${formatBackupSize(new Blob([json]).size)}`);
      })
      .catch((error: unknown) => {
        if (active)
          setLabel(
            `${t.backupSizeUnavailable}: ${error instanceof Error ? error.message : t.exportFailure}`,
          );
      });
    return () => {
      active = false;
    };
  }, [open, include, project?.id, project?.version]);
  return label;
}
