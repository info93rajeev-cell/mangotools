import type { PDFDocumentProxy } from 'pdfjs-dist';

let library: Promise<typeof import('pdfjs-dist')> | null = null;

export async function openDrawingPdf(
  bytes: ArrayBuffer,
): Promise<{ document: PDFDocumentProxy; release: () => void }> {
  // Reuse the existing browser compatibility initialization without rendering thumbnails.
  await import('../pdfPageThumbs.ts');
  library ??= Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]).then(([pdf, worker]) => {
    pdf.GlobalWorkerOptions.workerSrc = worker.default;
    return pdf;
  });
  const pdf = await library;
  const task = pdf.getDocument({ data: new Uint8Array(bytes.slice(0)) });
  let document: PDFDocumentProxy;
  try {
    document = await task.promise;
  } catch (error) {
    void task.destroy();
    throw error;
  }
  return {
    document,
    release: () => {
      void task.destroy();
    },
  };
}
