/**
 * The on-device background-removal model (BiRefNet-lite), shared by Quick Auto
 * Removal and the Advanced Pen studio's Auto Select.
 *
 * The model is served by this site itself, under /models/ (staged by
 * scripts/models/stage-background-remover-models.ts). Large .onnx files arrive in <25 MiB parts
 * and are joined in the browser, so nothing is fetched from another host and the photo never
 * leaves the device.
 */

import { type AlphaMask, subjectMask } from './backgroundModelEngine.ts';
import { installChunkedModelFetch } from './chunkedModelFetch.ts';
import { closerCutout } from './closerCutout.ts';

const MODEL_PATH_PREFIX = '/models/birefnet-lite-512/';

export interface ModelProgress {
  stage: string;
  progress: number;
  message: string;
}

export interface OnDeviceCutoutOptions {
  onProgress?: (info: ModelProgress) => void;
  signal?: AbortSignal;
  /** The photo's own bytes. The cutout is kept while they are in use, so that a new background,
   *  format or shadow does not run the model again. */
  keepFor?: Uint8Array;
}

/** Same-origin model host; tests may point it elsewhere via window.__MANGOTOOLS_MODELS_HOST__. */
function modelHost(): string {
  const raw = (window as unknown as { __MANGOTOOLS_MODELS_HOST__?: string })
    .__MANGOTOOLS_MODELS_HOST__;
  return raw && raw !== '/' ? raw : `${window.location.origin}/`;
}

async function configureOrtWasm(isolated: boolean): Promise<void> {
  try {
    const ort = await import('onnxruntime-web');
    if (ort?.env?.wasm) {
      ort.env.wasm.wasmPaths = '/wasm/';
      if (!isolated) ort.env.wasm.numThreads = 1;
    }
  } catch {
    // onnxruntime-web is optional here; transformers.js configures its own copy.
  }
}

export async function configureOnDeviceModel(): Promise<void> {
  const { env } = await import('@huggingface/transformers');
  env.allowLocalModels = false;
  env.allowRemoteModels = true;
  env.remoteHost = modelHost();
  env.remotePathTemplate = 'models/birefnet-lite-512/{revision}/';
  installChunkedModelFetch([MODEL_PATH_PREFIX]);

  const isolated = typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated;
  if (env.backends?.onnx?.wasm) {
    env.backends.onnx.wasm.wasmPaths = '/wasm/';
    if (!isolated) env.backends.onnx.wasm.numThreads = 1;
  }
  await configureOrtWasm(isolated);
}

function maskedPhoto(photo: ImageBitmap, mask: AlphaMask): Promise<Blob> {
  const small = document.createElement('canvas');
  small.width = mask.w;
  small.height = mask.h;
  const smallCtx = small.getContext('2d');
  const full = document.createElement('canvas');
  full.width = photo.width;
  full.height = photo.height;
  const ctx = full.getContext('2d');
  if (!smallCtx || !ctx) throw new Error('canvas unavailable');
  const pixels = smallCtx.createImageData(mask.w, mask.h);
  for (let i = 0; i < mask.data.length; i++) {
    pixels.data[i * 4 + 3] = Math.round((mask.data[i] ?? 0) * 255);
  }
  smallCtx.putImageData(pixels, 0, 0);
  ctx.drawImage(photo, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, full.width, full.height);
  return new Promise((done, fail) =>
    full.toBlob((b) => (b ? done(b) : fail(new Error('encode failed'))), 'image/png'),
  );
}

async function cutOnce(photo: Blob, onShare?: (share: number) => void): Promise<Blob> {
  const mask = await subjectMask(photo, onShare);
  const bitmap = await createImageBitmap(photo, { imageOrientation: 'from-image' });
  try {
    return await maskedPhoto(bitmap, mask);
  } finally {
    bitmap.close();
  }
}

const kept = new WeakMap<Uint8Array, Blob>();

/** Run the model on `input` and return a PNG whose alpha channel is the subject mask. */
export async function cutoutOnDevice(
  input: Blob,
  options: OnDeviceCutoutOptions = {},
): Promise<Blob> {
  const known = options.keepFor && kept.get(options.keepFor);
  if (known) return known;
  const cutout = await runModel(input, options);
  if (options.keepFor) kept.set(options.keepFor, cutout);
  return cutout;
}

async function runModel(input: Blob, options: OnDeviceCutoutOptions): Promise<Blob> {
  const report = (stage: string, progress: number, message: string) => {
    options.signal?.throwIfAborted();
    options.onProgress?.({ stage, progress, message });
  };
  report('preparing', 0.03, 'Preparing image…');
  await configureOnDeviceModel();
  const first = await cutOnce(input, (share) =>
    options.onProgress?.({
      stage: 'downloading',
      progress: 0.08 + share * 0.6,
      message: 'Loading the model…',
    }),
  );
  report('processing', 0.82, 'Checking edges…');
  // A second look, closer in, is an improvement and never a reason to fail.
  const closer = await closerCutout(input, first, (part) => cutOnce(part)).catch(() => null);
  report('finishing', 0.94, 'Finishing edges…');
  return closer ?? first;
}
