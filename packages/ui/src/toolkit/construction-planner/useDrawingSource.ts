import type { ConstructionProject, DrawingReference, ProjectStore } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useState } from 'preact/hooks';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { openDrawingPdf } from './drawingPdf.ts';

interface DrawingResource {
  pdf: PDFDocumentProxy | null;
  imageUrl: string;
  release: () => void;
}
async function drawingResource(
  projectId: string,
  drawing: DrawingReference,
  store: ProjectStore,
): Promise<DrawingResource> {
  const data = await store.getDrawing(projectId, drawing.id);
  if (!data) throw new Error(t.missingDrawing);
  const bytes = data instanceof Blob ? await data.arrayBuffer() : data;
  if (drawing.mimeType === 'application/pdf') {
    const loaded = await openDrawingPdf(bytes);
    return { pdf: loaded.document, imageUrl: '', release: loaded.release };
  }
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(drawing.mimeType))
    throw new Error(t.invalidDrawing);
  const url = URL.createObjectURL(new Blob([bytes], { type: drawing.mimeType }));
  return { pdf: null, imageUrl: url, release: () => URL.revokeObjectURL(url) };
}
export function useDrawingSource(
  project: ConstructionProject | null,
  drawing: DrawingReference | undefined,
  store: ProjectStore,
) {
  const [resource, setResource] = useState<DrawingResource | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setResource(null);
    setError('');
    setLoading(false);
    if (!project || !drawing) return;
    let active = true;
    let loaded: DrawingResource | null = null;
    setLoading(true);
    void drawingResource(project.id, drawing, store)
      .then((next) => {
        loaded = next;
        if (active) setResource(next);
        else next.release();
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : t.drawingRenderFailed);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      loaded?.release();
    };
  }, [project, drawing, store]);
  return {
    pdf: resource?.pdf ?? null,
    imageUrl: resource?.imageUrl ?? '',
    error,
    setError,
    loading,
  };
}
