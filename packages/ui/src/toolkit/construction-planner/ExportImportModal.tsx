import {
  type ConstructionProject,
  type ImportProjectResult,
  importProject,
} from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { entryCount } from './backupCompare.ts';
import { backupFileName } from './backupPresentation.ts';
import { backupModalStrings as bs, localizeBackupError } from './backupStrings.ts';
import styles from './constructionPlanner.module.css';
import { recordBackupDownload } from './site/backupReminder.ts';
import { formatSiteDate } from './site/siteFormat.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import { useBackupSize } from './useBackupSize.ts';
import { usePlannerDialog } from './usePlannerDialog.ts';

interface ExportImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ConstructionProject | null;
  onProjectImported: (result: ImportProjectResult) => Promise<void>;
  onExportProject: (includeDrawings: boolean) => Promise<string>;
  onExported?: (projectId: string) => void;
  existingProjectIds: string[];
  /** Reads a saved project, so a backup is always compared with what it would replace. */
  onReadStored: (projectId: string) => Promise<ConstructionProject | null>;
  lang?: SiteLanguage;
}

type ImportConflict = Extract<ImportProjectResult, { status: 'conflict' }>;

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function VersionLine({
  label,
  project,
  lang,
}: {
  label: string;
  project: ConstructionProject;
  lang: SiteLanguage;
}) {
  const day = project.updatedAt.slice(0, 10);
  return (
    <p class={styles.conflictDesc}>
      {label}: <strong>{day ? formatSiteDate(day, lang) : '–'}</strong> · {entryCount(project)}{' '}
      {bs.entriesWord[lang]}
    </p>
  );
}

function ConflictView({
  conflict,
  here,
  file,
  lang,
  onResolve,
  onCancel,
}: {
  conflict: ImportConflict;
  /** The saved project that the file would replace, open or not. */
  here: ConstructionProject | null;
  file: ConstructionProject | null;
  lang: SiteLanguage;
  onResolve: (res: 'replace' | 'copy') => void;
  onCancel: () => void;
}) {
  return (
    <div class={styles.conflictBox}>
      <div class={styles.conflictHeader}>
        <span class={styles.noticeIcon}>
          <Icon name="triangle-alert" />
        </span>
        <h3 class={styles.conflictTitle}>{bs.conflictTitle[lang]}</h3>
      </div>
      <p class={styles.conflictDesc}>
        <strong>{conflict.existingProjectName}</strong>
      </p>
      {here && <VersionLine label={bs.hereLabel[lang]} project={here} lang={lang} />}
      {file && <VersionLine label={bs.fileLabel[lang]} project={file} lang={lang} />}
      {here && file && entryCount(file) < entryCount(here) && (
        <p class={styles.conflictDesc} role="note">
          ⚠ {bs.fewerWarning[lang]}
        </p>
      )}
      <div class={styles.conflictActions}>
        <Button variant="primary" onClick={() => onResolve('copy')}>
          {bs.copyBtn[lang]}
        </Button>
        <Button variant="secondary" onClick={() => onResolve('replace')}>
          {bs.replaceBtn[lang]}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          {bs.cancelBtn[lang]}
        </Button>
      </div>
    </div>
  );
}

interface ExportImportSectionsProps {
  project: ConstructionProject | null;
  includeDrawings: boolean;
  lang: SiteLanguage;
  onToggleDrawings: (val: boolean) => void;
  onExport: () => void;
  sizeLabel: string;
  onFileSelected: (e: preact.JSX.TargetedEvent<HTMLInputElement>) => void;
}

function ExportImportSections({
  project,
  includeDrawings,
  lang,
  onToggleDrawings,
  onExport,
  onFileSelected,
  sizeLabel,
}: ExportImportSectionsProps) {
  return (
    <div class={styles.exportImportBody}>
      <section class={styles.modalSection}>
        <h3 class={styles.sectionSubtitle}>{bs.exportSection[lang]}</h3>
        <p class={styles.sectionHelp}>{bs.exportHelp[lang]}</p>
        <label class={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={includeDrawings}
            onChange={(e) => onToggleDrawings((e.target as HTMLInputElement).checked)}
          />
          <span>{bs.includeDrawings[lang]}</span>
        </label>
        {project && <p role="status">{sizeLabel}</p>}
        <Button variant="primary" icon="download" onClick={onExport} disabled={!project}>
          {bs.exportBtn[lang]}
        </Button>
      </section>

      <hr class={styles.modalDivider} />

      <section class={styles.modalSection}>
        <h3 class={styles.sectionSubtitle}>{bs.importSection[lang]}</h3>
        <p class={styles.sectionHelp}>{bs.importHelp[lang]}</p>
        <input
          type="file"
          accept=".json"
          aria-label={bs.importInputLabel[lang]}
          class={styles.fileInput}
          onChange={onFileSelected}
        />
      </section>
    </div>
  );
}

function useExportImportState(
  project: ConstructionProject | null,
  existingProjectIds: string[],
  lang: SiteLanguage,
  onProjectImported: (result: ImportProjectResult) => Promise<void>,
  onClose: () => void,
  onExportProject: (includeDrawings: boolean) => Promise<string>,
  onExported: ((projectId: string) => void) | undefined,
  onReadStored: ExportImportModalProps['onReadStored'],
) {
  const [here, setHere] = useState<ConstructionProject | null>(null);
  const [includeDrawings, setIncludeDrawings] = useState(true);
  const [conflict, setConflict] = useState<ImportConflict | null>(null);
  const [fileProject, setFileProject] = useState<ConstructionProject | null>(null);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleExport = async () => {
    if (!project) return;
    try {
      const jsonStr = await onExportProject(includeDrawings);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      triggerDownload(blob, backupFileName(project.name, includeDrawings));
      recordBackupDownload(project.id);
      onExported?.(project.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? localizeBackupError(err.message, lang) : bs.exportFail[lang],
      );
    }
  };

  const handleFile = async (e: preact.JSX.TargetedEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setPendingText(text);
      const res = importProject(text, { existingProjectIds });
      if (res.status === 'conflict') {
        const inFile = importProject(text, { existingProjectIds: [] });
        setFileProject(inFile.status === 'success' ? inFile.project : null);
        setHere(await onReadStored(res.existingProjectId));
        setConflict(res);
      } else {
        await onProjectImported(res);
        onClose();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? localizeBackupError(err.message, lang) : bs.importFail[lang],
      );
    }
  };

  const handleResolve = async (resolution: 'replace' | 'copy') => {
    if (!pendingText) return;
    try {
      const res = importProject(pendingText, {
        existingProjectIds,
        onConflict: resolution,
      });
      if (res.status === 'success') {
        await onProjectImported(res);
        setConflict(null);
        onClose();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? localizeBackupError(err.message, lang) : bs.importFail[lang],
      );
    }
  };

  return {
    includeDrawings,
    setIncludeDrawings,
    conflict,
    here,
    fileProject,
    setConflict,
    errorMsg,
    handleExport,
    handleFile,
    handleResolve,
  };
}

export function ExportImportModal({
  isOpen,
  onClose,
  project,
  onProjectImported,
  existingProjectIds,
  onExportProject,
  onExported,
  onReadStored,
  lang = 'hi',
}: ExportImportModalProps) {
  const state = useExportImportState(
    project,
    existingProjectIds,
    lang,
    onProjectImported,
    onClose,
    onExportProject,
    onExported,
    onReadStored,
  );
  const sizeLabel = useBackupSize(isOpen, state.includeDrawings, project, onExportProject, lang);
  const dialogRef = usePlannerDialog(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      class={styles.modalOverlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div class={styles.modalDialog}>
        <div class={styles.modalHeader}>
          <div class={styles.modalTitleRow}>
            <span class={styles.cardIconBlue}>
              <Icon name="share-2" />
            </span>
            <h2 id="share-modal-title" class={styles.modalTitle}>
              {bs.title[lang]}
            </h2>
          </div>
          <button
            type="button"
            class={styles.modalCloseBtn}
            onClick={onClose}
            aria-label={bs.close[lang]}
          >
            <Icon name="x" />
          </button>
        </div>
        {state.errorMsg && (
          <div class={styles.noticeAlertRed} role="alert">
            <span class={styles.noticeIcon}>
              <Icon name="circle-alert" />
            </span>
            <p class={styles.noticeText}>{state.errorMsg}</p>
          </div>
        )}
        {state.conflict ? (
          <ConflictView
            conflict={state.conflict}
            here={state.here}
            file={state.fileProject}
            lang={lang}
            onResolve={state.handleResolve}
            onCancel={() => state.setConflict(null)}
          />
        ) : (
          <ExportImportSections
            project={project}
            lang={lang}
            sizeLabel={sizeLabel}
            includeDrawings={state.includeDrawings}
            onToggleDrawings={state.setIncludeDrawings}
            onExport={state.handleExport}
            onFileSelected={state.handleFile}
          />
        )}
      </div>
    </div>
  );
}
