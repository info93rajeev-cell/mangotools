import { err, type OpWarning, ok, type Result, warning } from '@mangotools/core';
import type { TransparencyMode } from './edgeMatteRefinement.ts';
import { cutoutOnDevice } from './onDeviceBackgroundModel.ts';
import { convertCutoutToPdf } from './personSegmentation.ts';
import { applyProductShadowAndBackground, type ShadowMode } from './productShadowEngine.ts';
import { refineForBackground } from './refineCutoutImage.ts';
import { REFINE_LIMIT_PIXELS, refineLargeCutout } from './refineLargeCutout.ts';
import type {
  BgFile,
  BgOutputFormat,
  ImageBackgroundRemoverResultData,
} from './useImageBackgroundRemover.ts';

export interface UniversalCutoutInput {
  file: BgFile;
  imageSrc: string | null;
  outputFormat: BgOutputFormat;
  quality: number;
  tolerance?: number;
  feather?: number;
  transparencyMode?: TransparencyMode;
  shadowMode?: ShadowMode;
  shadowOpacity?: number;
  replacementBackground: string;
  customFileName: string;
  onProgress?: (info: { stage: string; progress: number; message: string }) => void;
  signal?: AbortSignal;
}

function evaluateAlphaCoverage(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): { foregroundRatio: number; hasSubject: boolean } {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const total = width * height;
  if (total === 0) return { foregroundRatio: 0, hasSubject: false };

  let opaqueCount = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 25) {
      opaqueCount++;
    }
  }

  const ratio = opaqueCount / total;
  const hasSubject = ratio >= 0.015 && ratio <= 0.985;
  return { foregroundRatio: ratio, hasSubject };
}

function encodeCanvasBlob(
  canvas: HTMLCanvasElement,
  format: BgOutputFormat,
  quality: number,
): Promise<Blob> {
  const isJpg = format === 'jpg';
  const isWebp = format === 'webp';
  const mime = isJpg ? 'image/jpeg' : isWebp ? 'image/webp' : 'image/png';
  const q = isJpg || isWebp ? Math.max(0.1, Math.min(1.0, quality / 100)) : undefined;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode output canvas'))),
      mime,
      q,
    );
  });
}

function resolveMime(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function buildResultData(
  input: UniversalCutoutInput,
  bytes: Uint8Array,
  w: number,
  h: number,
  outExt: string,
  warnings: OpWarning[],
): ImageBackgroundRemoverResultData {
  const rawBase = input.customFileName.trim()
    ? input.customFileName
        .trim()
        .replace(/[<>:"/\\|?*]/g, '')
        .replace(/\.[^.]+$/, '')
    : input.file.name.replace(/\.[^.]+$/, '');
  const outName = input.customFileName.trim()
    ? `${rawBase}.${outExt}`
    : `${rawBase}-no-bg.${outExt}`;
  const origFormat = input.file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const outFormat = outExt.toLowerCase();
  const diff = bytes.byteLength - input.file.size;
  const pct = input.file.size > 0 ? (diff / input.file.size) * 100 : 0;

  return {
    fileName: outName,
    bytes,
    originalWidth: w,
    originalHeight: h,
    outputWidth: w,
    outputHeight: h,
    tolerance: input.tolerance ?? 0,
    feather: input.feather ?? 2,
    originalFileSize: input.file.size,
    outputFileSize: bytes.byteLength,
    sizeDifferenceBytes: diff,
    sizeChangePercent: Number(pct.toFixed(2)),
    originalFormat: origFormat,
    outputFormat: outFormat,
    warnings,
    mode: 'universal',
  };
}

interface RefinedCanvasBundle {
  canvas: HTMLCanvasElement;
  origCanvas: HTMLCanvasElement | null;
}

function decodeOriginal(input: UniversalCutoutInput): Promise<ImageBitmap> {
  const bytes = input.file.bytes;
  const buf = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  return createImageBitmap(new Blob([buf], { type: resolveMime(input.file.name) }));
}

/** Glass at any size, and Auto / Solid on photos over 16 MP (refineLargeCutout). */
async function largeOrGlassCanvas(
  input: UniversalCutoutInput,
  cutoutBitmap: ImageBitmap,
  w: number,
  h: number,
): Promise<RefinedCanvasBundle | null> {
  try {
    const orig = await decodeOriginal(input);
    const canvas = refineLargeCutout(orig, cutoutBitmap, w, h, input);
    if (!canvas) return null;
    // The original is kept for the Cast shadow only when it fits in memory comfortably.
    let origCanvas: HTMLCanvasElement | null = null;
    if (w * h <= REFINE_LIMIT_PIXELS) {
      origCanvas = document.createElement('canvas');
      origCanvas.width = w;
      origCanvas.height = h;
      origCanvas.getContext('2d')?.drawImage(orig, 0, 0, w, h);
    }
    return { canvas, origCanvas };
  } catch (e) {
    console.error('matte refinement failed:', e);
    return null;
  }
}

async function createRefinedCanvas(
  input: UniversalCutoutInput,
  cutoutBitmap: ImageBitmap,
): Promise<RefinedCanvasBundle> {
  const w = cutoutBitmap.width;
  const h = cutoutBitmap.height;

  // Glass works a strip at a time; photos over 16 MP are refined on a 12 MP copy and merged.
  const glass = input.transparencyMode === 'glass' || input.transparencyMode === 'tinted';
  if (glass || w * h > REFINE_LIMIT_PIXELS) {
    const refined = await largeOrGlassCanvas(input, cutoutBitmap, w, h);
    if (refined) return refined;
  }

  // Last-resort guard (>16 MP and the strip path failed): keep the model's cutout as it is.
  if (w * h > REFINE_LIMIT_PIXELS) {
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = w;
    fallbackCanvas.height = h;
    fallbackCanvas.getContext('2d')?.drawImage(cutoutBitmap, 0, 0);
    return { canvas: fallbackCanvas, origCanvas: null };
  }

  try {
    const origBuffer = input.file.bytes.buffer.slice(
      input.file.bytes.byteOffset,
      input.file.bytes.byteOffset + input.file.bytes.byteLength,
    ) as ArrayBuffer;
    const origBlob = new Blob([origBuffer], { type: resolveMime(input.file.name) });
    const origBitmap = await createImageBitmap(origBlob);

    const cOrig = document.createElement('canvas');
    cOrig.width = w;
    cOrig.height = h;
    const ctxOrig = cOrig.getContext('2d', { willReadFrequently: true });

    const cCut = document.createElement('canvas');
    cCut.width = w;
    cCut.height = h;
    const ctxCut = cCut.getContext('2d', { willReadFrequently: true });

    if (ctxOrig && ctxCut) {
      ctxOrig.drawImage(origBitmap, 0, 0, w, h);
      ctxCut.drawImage(cutoutBitmap, 0, 0, w, h);
      const refinedData = refineForBackground(ctxOrig, ctxCut, w, h, input);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctxFinal = canvas.getContext('2d');
      if (ctxFinal) {
        ctxFinal.putImageData(refinedData, 0, 0);
        return { canvas, origCanvas: cOrig };
      }
    }
  } catch (err) {
    console.error('createRefinedCanvas failed:', err);
    // fallback to original cutout canvas if refined bitmap creation fails
  }

  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = w;
  fallbackCanvas.height = h;
  fallbackCanvas.getContext('2d')?.drawImage(cutoutBitmap, 0, 0);
  return { canvas: fallbackCanvas, origCanvas: null };
}

async function assembleCutoutResult(
  input: UniversalCutoutInput,
  blob: Blob,
): Promise<Result<ImageBackgroundRemoverResultData>> {
  const bitmap = await createImageBitmap(blob);
  const { canvas, origCanvas } = await createRefinedCanvas(input, bitmap);
  const ctx = canvas.getContext('2d');
  if (!ctx) return err('IMAGE_BACKGROUND_REMOVAL_FAILED');
  const coverage = evaluateAlphaCoverage(ctx, canvas.width, canvas.height);
  const warnings: OpWarning[] = [];
  if (!coverage.hasSubject) {
    warnings.push(
      warning('NO_CLEAR_FOREGROUND', {
        details: {
          empty: coverage.foregroundRatio < 0.015,
          info: 'No distinct foreground subject detected. Universal Background Remover works best on people, products, pets, vehicles, and objects.',
        },
      }),
    );
  }

  const targetBg =
    input.outputFormat === 'jpg' && input.replacementBackground === 'transparent'
      ? '#ffffff'
      : input.replacementBackground;
  const finalCanvas = applyProductShadowAndBackground(canvas, origCanvas, {
    mode: input.shadowMode ?? 'none',
    opacity: (input.shadowOpacity ?? 40) / 100,
    replacementBackground: targetBg,
  });

  const isPdf = input.outputFormat === 'pdf';
  const exportFormat = isPdf ? 'png' : input.outputFormat;
  const outBlob = await encodeCanvasBlob(finalCanvas, exportFormat, input.quality);
  const arrayBuf = await outBlob.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);

  const rawBase = input.customFileName.trim()
    ? input.customFileName
        .trim()
        .replace(/[<>:"/\\|?*]/g, '')
        .replace(/\.[^.]+$/, '')
    : input.file.name.replace(/\.[^.]+$/, '');
  const resultData = buildResultData(
    input,
    bytes,
    canvas.width,
    canvas.height,
    exportFormat,
    warnings,
  );

  if (isPdf) {
    return convertCutoutToPdf(input.file.size, rawBase, resultData);
  }

  return ok(resultData, warnings);
}

export async function executeUniversalCutout(
  input: UniversalCutoutInput,
): Promise<Result<ImageBackgroundRemoverResultData>> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return err('IMAGE_BACKGROUND_REMOVAL_FAILED');
  }

  const mime = resolveMime(input.file.name);
  const safeBuffer = input.file.bytes.buffer.slice(
    input.file.bytes.byteOffset,
    input.file.bytes.byteOffset + input.file.bytes.byteLength,
  ) as ArrayBuffer;
  const inputBlob = new Blob([safeBuffer], { type: mime });

  try {
    const cutout = await cutoutOnDevice(inputBlob, {
      ...(input.onProgress ? { onProgress: input.onProgress } : {}),
      ...(input.signal ? { signal: input.signal } : {}),
      keepFor: input.file.bytes,
    });
    input.onProgress?.({
      stage: 'finishing',
      progress: 0.96,
      message: 'Compositing shadow & canvas…',
    });
    return await assembleCutoutResult(input, cutout);
  } catch (e) {
    console.error('Universal cutout execution error:', e);
    return err('IMAGE_BACKGROUND_REMOVAL_FAILED', {
      details: { message: e instanceof Error ? e.message : String(e) },
    });
  }
}
