import type { ResolvedPreset } from '@mangotools/schemas';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { FilePhase } from '../archetypes/useFileTool.ts';
import { AdvancedPenStudioLayout } from './AdvancedPenStudioLayout.tsx';
import penStyles from './advancedPenSelection.module.css';
import { ImageBackgroundRemoverCanvas } from './ImageBackgroundRemoverCanvas.tsx';
import { ImageBackgroundRemoverControls } from './ImageBackgroundRemoverControls.tsx';
import { ImageBackgroundRemoverResult } from './ImageBackgroundRemoverResult.tsx';
import { ImageMobileActionBar } from './ImageMobileActionBar.tsx';
import styles from './imageBackgroundRemover.module.css';
import type { CropFile } from './imageFileInspection.ts';
import { SAMPLE_NAME } from './samplePalaceImage.ts';
import { useFreshCutout } from './useFreshCutout.ts';
import { useImageBackgroundRemover } from './useImageBackgroundRemover.ts';

/** The photo open in Quick Auto, as a File for the pen studio (the sample is not handed over). */
function toBrowserFile(f: CropFile | null): File | null {
  if (!f || f.name === SAMPLE_NAME) return null;
  const ext = f.name.split('.').pop()?.toLowerCase();
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  return new File([f.bytes as BlobPart], f.name, { type });
}

export interface ImageBackgroundRemoverLayoutProps {
  idPrefix: string;
  toolId: string;
  preset: ResolvedPreset;
  notify: (message: string) => void;
  onPhase: (phase: FilePhase) => void;
}

type Mode = 'quick' | 'pen';

function ModeBar({
  activeMode,
  strings,
  openMode,
}: {
  activeMode: Mode;
  strings: ResolvedPreset['strings'];
  openMode: (mode: Mode) => void;
}) {
  return (
    <div class={styles.topBarRow}>
      <div class={penStyles.modeSwitcherBar}>
        <button
          type="button"
          aria-pressed={activeMode === 'quick'}
          class={`${penStyles.modeTabBtn} ${activeMode === 'quick' ? penStyles.modeTabActive : ''}`}
          onClick={() => openMode('quick')}
        >
          <span>🪄</span>
          <span>Quick Auto Removal</span>
        </button>

        <button
          type="button"
          aria-pressed={activeMode === 'pen'}
          class={`${penStyles.modeTabBtn} ${activeMode === 'pen' ? penStyles.modeTabActive : ''}`}
          onClick={() => openMode('pen')}
        >
          <span>✒️</span>
          <span>Advanced Pen Selection & Feather</span>
        </button>
      </div>

      <p class={styles.aiDisclosure} data-ai-disclosure={activeMode}>
        {activeMode === 'pen' ? strings['disclosure.pen'] : strings['disclosure.quick']}
      </p>
    </div>
  );
}

/** A photo dropped anywhere on the tool is taken, not only on the small upload box. */
function useDrop(active: boolean, take: (file: File) => void) {
  const [dropping, setDropping] = useState(false);
  return {
    dropping,
    onDragOver: (e: DragEvent) => {
      if (!active) return;
      e.preventDefault();
      setDropping(true);
    },
    onDragLeave: () => setDropping(false),
    onDrop: (e: DragEvent) => {
      setDropping(false);
      if (!active || e.defaultPrevented) return;
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (file) take(file);
    },
  };
}

export function ImageBackgroundRemoverLayout({
  idPrefix,
  toolId,
  preset,
  notify,
  onPhase,
}: ImageBackgroundRemoverLayoutProps) {
  const [activeMode, setActiveMode] = useState<Mode>('quick');
  const bgRemover = useImageBackgroundRemover(preset, toolId, notify, onPhase);

  const [penOpened, setPenOpened] = useState(false);
  const drop = useDrop(activeMode === 'quick', (file) => void bgRemover.loadFile(file));
  const stage = useRef<HTMLDivElement>(null);
  useFreshCutout(bgRemover);
  useEffect(() => {
    // On a phone the photo lies below the settings, so the person is taken to it.
    if (bgRemover.phase === 'running' && window.matchMedia('(max-width: 768px)').matches)
      stage.current?.querySelector('[data-bg-stage]')?.scrollIntoView({ block: 'center' });
  }, [bgRemover.phase]);
  const openMode = (mode: Mode) => {
    if (mode === 'pen') setPenOpened(true);
    setActiveMode(mode);
  };
  const hasFile = !!bgRemover.file;
  const handOver = useMemo(() => toBrowserFile(bgRemover.file), [bgRemover.file]);
  const isError = bgRemover.phase === 'error' || !!bgRemover.error;
  const isBusy = bgRemover.phase === 'running';

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a photo dropped anywhere on the tool is taken
    <div
      class={styles.container}
      data-image-bg-remover-layout=""
      data-dropping={String(drop.dropping)}
      ref={stage}
      onDragOver={drop.onDragOver}
      onDragLeave={drop.onDragLeave}
      onDrop={drop.onDrop}
    >
      <ModeBar activeMode={activeMode} strings={preset.strings} openMode={openMode} />

      {/* The pen studio stays in place once opened, so that a look at the other tab loses no work. */}
      {penOpened && (
        <div hidden={activeMode !== 'pen'}>
          <AdvancedPenStudioLayout notify={notify} initialFile={handOver} />
        </div>
      )}
      {activeMode === 'quick' && (
        /* STANDARD 3-PANEL AUTO REMOVAL WORKBENCH */
        <div class={styles.workbench3Panel} data-has-file={String(hasFile)}>
          <ImageBackgroundRemoverControls
            idPrefix={idPrefix}
            preset={preset}
            bgRemover={bgRemover}
            onSelectFile={(file) => void bgRemover.loadFile(file)}
            onTrySample={() => void bgRemover.loadSample()}
          />
          <ImageBackgroundRemoverCanvas idPrefix={idPrefix} bgRemover={bgRemover} />
          <ImageBackgroundRemoverResult idPrefix={idPrefix} preset={preset} bgRemover={bgRemover} />
        </div>
      )}

      {activeMode === 'quick' && (
        <ImageMobileActionBar
          hasFile={hasFile}
          phase={bgRemover.phase}
          primaryLabel="Remove Background"
          busyLabel={`${Math.round((bgRemover.progressInfo?.progress ?? 0) * 100)}%`}
          onPrimaryClick={() => void bgRemover.executeRemoveBackground()}
          outputFileSize={bgRemover.result?.outputFileSize}
          onDownload={() => void bgRemover.downloadResult('original')}
          downloadLabel="Download transparent image"
          isDownloadDisabled={!hasFile || isBusy || isError}
          onReset={bgRemover.reset}
        />
      )}
    </div>
  );
}
