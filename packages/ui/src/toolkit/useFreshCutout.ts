/**
 * Upload, wait, done: the cutout starts by itself when a photo is opened, and is made again when a
 * setting changes. The model runs once for each photo, so a change of background or format takes
 * about a second.
 */
import { useEffect, useRef } from 'preact/hooks';
import { SAMPLE_NAME } from './samplePalaceImage.ts';
import type { UseImageBackgroundRemoverReturn } from './useImageBackgroundRemover.ts';

const SETTLE_MS = 250;

export function useFreshCutout(tool: UseImageBackgroundRemoverReturn): void {
  const done = useRef<{ file: unknown; settings: string }>({ file: null, settings: '' });
  const settings = [
    tool.removalMode,
    tool.outputFormat,
    tool.quality,
    tool.tolerance,
    tool.feather,
    tool.transparencyMode,
    tool.shadowMode,
    tool.shadowOpacity,
    tool.targetColor,
    tool.replacementBackground,
    tool.customFileName,
  ].join('|');

  useEffect(() => {
    const { file, phase, error } = tool;
    if (!file || phase === 'running' || error) return;
    const last = done.current;
    if (last.file === file && last.settings === settings) return;
    // The sample comes with its cutout. It is made again only when a setting changes.
    if (last.file !== file && file.name === SAMPLE_NAME) {
      done.current = { file, settings };
      return;
    }
    const timer = setTimeout(() => {
      done.current = { file, settings };
      void tool.executeRemoveBackground();
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [tool.file, settings, tool.phase, tool.error]);
}
