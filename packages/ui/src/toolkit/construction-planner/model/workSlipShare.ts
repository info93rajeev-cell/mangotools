/** Sends the slip out: the phone's share sheet first, else a picture and copied text. */
import type { SiteLanguage } from '../site/siteStrings.ts';
import { modelText } from './modelStrings.ts';
import { buildWorkSlipText, type WorkSlipData } from './workSlip.ts';
import { workSlipStrings as ws } from './workSlipStrings.ts';

function dataUrlToJpegFile(dataUrl: string, fileName: string): File | null {
  try {
    const [head, body] = dataUrl.split(',');
    if (!head || !body) return null;
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], fileName, { type: 'image/jpeg' });
  } catch {
    return null;
  }
}

export function downloadDataUrl(dataUrl: string, fileName: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  a.click();
}

export type WorkSlipShareStatus = 'shared' | 'downloaded-copied' | 'copied' | 'failed';

/** Without a picture, as in a house without a drawing, the words alone are sent. */
async function openShareSheet(
  nav: Navigator | undefined,
  words: { title: string; text: string },
  file: File | null,
): Promise<'shared' | 'failed' | null> {
  const files = file && nav?.canShare?.({ files: [file] }) ? [file] : undefined;
  if (!nav?.share || (file && !files)) return null;
  try {
    await nav.share({ ...words, ...(files && { files }) });
    return 'shared';
  } catch (err) {
    return err instanceof DOMException && err.name === 'AbortError' ? 'failed' : null;
  }
}

export async function shareWorkSlip(
  slip: WorkSlipData,
  imageDataUrl: string | null,
  lang: SiteLanguage,
): Promise<WorkSlipShareStatus> {
  const text = buildWorkSlipText(slip, lang);
  const fileName = `work-slip-${slip.date}.jpg`;
  const file = imageDataUrl ? dataUrlToJpegFile(imageDataUrl, fileName) : null;
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const sent = await openShareSheet(nav, { title: modelText(ws.title, lang), text }, file);
  if (sent) return sent;
  let copied = false;
  try {
    await nav?.clipboard?.writeText(text);
    copied = true;
  } catch {
    copied = false;
  }
  if (imageDataUrl) {
    downloadDataUrl(imageDataUrl, fileName);
    return copied ? 'downloaded-copied' : 'failed';
  }
  return copied ? 'copied' : 'failed';
}
