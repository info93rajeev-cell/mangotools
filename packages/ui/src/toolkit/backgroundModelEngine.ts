/**
 * Runs BiRefNet-lite in the browser: WebGPU where it works, otherwise WASM.
 *
 * The model answers in logits (about -16 to +16), under the name `output_image`. They have to go
 * through a sigmoid to become opacity. The library used before took them as opacity as they were,
 * so every soft edge was cut hard: hair, fur, whiskers and spokes were lost.
 */
const MODEL_ID = 'studioludens/birefnet-lite-512';
const MODEL_REVISION = '4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7';
const WEBGPU_FAILED = `background-model:webgpu-failed:${MODEL_REVISION}`;

type Provider = 'webgpu' | 'wasm';

export interface AlphaMask {
  data: Float32Array;
  w: number;
  h: number;
}

interface Tensor {
  data: ArrayLike<number>;
  dims: number[];
}
interface Engine {
  processor: (image: unknown) => Promise<{ pixel_values: unknown }>;
  model: (input: { input_image: unknown }) => Promise<Record<string, Tensor>>;
}

const engines: Partial<Record<Provider, Promise<Engine>>> = {};
let webgpuWorks = true;

/** Opacity 0..1 from the model's own numbers, whether they are logits or already opacity. */
export function toOpacity(raw: ArrayLike<number>): Float32Array {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < raw.length; i++) {
    min = Math.min(min, raw[i] ?? 0);
    max = Math.max(max, raw[i] ?? 0);
  }
  const logits = min < -0.01 || max > 1.01;
  const out = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i] ?? 0;
    out[i] = logits ? 1 / (1 + Math.exp(-v)) : v;
  }
  return out;
}

/** Some graphics drivers return an empty or broken mask without any error. */
export function isUsableMask(mask: Float32Array, expected: number): boolean {
  if (mask.length !== expected || expected === 0) return false;
  let min = 1;
  let max = 0;
  for (const v of mask) {
    if (!Number.isFinite(v)) return false;
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  return max >= 0.05 && max - min >= 0.005;
}

function preferred(): Provider {
  if (!webgpuWorks || typeof navigator === 'undefined' || !('gpu' in navigator)) return 'wasm';
  try {
    return localStorage.getItem(WEBGPU_FAILED) === navigator.userAgent ? 'wasm' : 'webgpu';
  } catch {
    return 'webgpu';
  }
}

function rememberFailure(): void {
  webgpuWorks = false;
  try {
    localStorage.setItem(WEBGPU_FAILED, navigator.userAgent);
  } catch {
    // Private windows may refuse storage. This visit still avoids WebGPU.
  }
}

async function load(provider: Provider, onShare: (share: number) => void): Promise<Engine> {
  const { AutoModel, AutoProcessor, env } = await import('@huggingface/transformers');
  env.useBrowserCache = typeof caches !== 'undefined';
  const progress_callback = (event: unknown) => {
    const e = event as { status?: string; file?: string; loaded?: number; total?: number };
    if (e.status === 'progress' && e.file?.endsWith('.onnx') && e.total)
      onShare(Math.min(1, (e.loaded ?? 0) / e.total));
  };
  const from = { revision: MODEL_REVISION, progress_callback };
  const processor = await AutoProcessor.from_pretrained(MODEL_ID, from);
  const model = await AutoModel.from_pretrained(MODEL_ID, {
    ...from,
    device: provider,
    dtype: provider === 'webgpu' ? 'fp16' : 'fp32',
  });
  return { processor, model } as unknown as Engine;
}

function engine(provider: Provider, onShare: (share: number) => void): Promise<Engine> {
  const ready = engines[provider] ?? load(provider, onShare);
  engines[provider] = ready;
  ready.catch(() => {
    delete engines[provider];
  });
  return ready;
}

async function look(use: Engine, photo: Blob): Promise<AlphaMask> {
  const { RawImage } = await import('@huggingface/transformers');
  const { pixel_values } = await use.processor(await RawImage.fromBlob(photo));
  const answer = await use.model({ input_image: pixel_values });
  const tensor = answer.output_image ?? answer.logits;
  if (!tensor) throw new Error('The model returned no mask');
  const h = tensor.dims.at(-2) ?? 0;
  const w = tensor.dims.at(-1) ?? 0;
  const data = toOpacity(tensor.data);
  return { data, w, h };
}

/** The subject's opacity at the model's own size. `onShare` reports the download, 0 to 1. */
export async function subjectMask(
  photo: Blob,
  onShare: (share: number) => void = () => undefined,
): Promise<AlphaMask> {
  if (preferred() === 'webgpu') {
    try {
      const mask = await look(await engine('webgpu', onShare), photo);
      if (isUsableMask(mask.data, mask.w * mask.h)) return mask;
    } catch {
      // Falls through to WASM, which runs everywhere.
    }
    rememberFailure();
  }
  // An empty mask from WASM is an honest answer: there is no clear subject in the photo.
  const mask = await look(await engine('wasm', onShare), photo);
  if (mask.data.length !== mask.w * mask.h || mask.data.some((v) => !Number.isFinite(v)))
    throw new Error('The model returned a broken mask');
  return mask;
}
