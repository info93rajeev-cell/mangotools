import type { ConstructionProject } from '@mangotools/runtime';
import { useEffect, useRef, useState } from 'preact/hooks';
import { formatBackupSize } from './backupPresentation.ts';
import { localizeBackupError } from './backupStrings.ts';
import { backupSizeStrings as bs } from './drawingUploadStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export function useBackupSize(
  open: boolean,
  include: boolean,
  project: ConstructionProject | null,
  exporter: (include: boolean) => Promise<string>,
  lang: SiteLanguage = 'en',
) {
  const exportRef = useRef(exporter);
  exportRef.current = exporter;
  const [label, setLabel] = useState(bs.sizing[lang] as string);
  useEffect(() => {
    let active = true;
    if (!open || !project) return;
    setLabel(bs.sizing[lang]);
    void exportRef
      .current(include)
      .then((json) => {
        if (active) setLabel(`${bs.size[lang]}: ${formatBackupSize(new Blob([json]).size)}`);
      })
      .catch((error: unknown) => {
        if (active)
          setLabel(
            `${bs.unavailable[lang]}: ${error instanceof Error ? localizeBackupError(error.message, lang) : bs.exportFailure[lang]}`,
          );
      });
    return () => {
      active = false;
    };
  }, [open, include, lang, project?.id, project?.version]);
  return label;
}
