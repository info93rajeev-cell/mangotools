import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef } from 'preact/hooks';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';

interface Props {
  doc: PDFDocumentProxy;
  page: number;
  zoom: number;
  onError: (message: string) => void;
}
export function DrawingPdfCanvas({ doc, page, zoom, onError }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    let cancel: (() => void) | undefined;
    void doc
      .getPage(page)
      .then(async (sheet) => {
        const canvas = canvasRef.current;
        if (!active || !canvas) return;
        const base = sheet.getViewport({ scale: 1 });
        const viewport = sheet.getViewport({ scale: (850 * zoom) / base.width });
        if (viewport.height > 12000 || viewport.width * viewport.height > 16000000)
          throw new Error(t.drawingTooLarge);
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const render = sheet.render({ canvas, viewport });
        cancel = () => render.cancel();
        await render.promise;
        sheet.cleanup();
      })
      .catch(() => {
        if (active) onError(t.drawingRenderFailed);
      });
    return () => {
      active = false;
      cancel?.();
    };
  }, [doc, page, zoom, onError]);
  return <canvas ref={canvasRef} aria-label={`${t.drawingPage} ${page}`} />;
}
