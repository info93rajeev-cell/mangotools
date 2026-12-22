import type { ConstructionProject, DrawingReference, ProjectStore } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useState } from 'preact/hooks';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { openDrawingPdf } from './drawingPdf.ts';

interface DrawingResource {
  dxf?: string;
  pdf: PDFDocumentProxy | null;
  imageUrl: string;
  release: () => void;
}
async function drawingResource(
  projectId: string,
  drawing: Pick<DrawingReference, 'id' | 'mimeType' | 'uploadedAt' | 'fileSizeBytes'>,
  store: ProjectStore,
): Promise<DrawingResource> {
  const data = await store.getDrawing(projectId, drawing.id);
  if (!data) throw new Error(t.missingDrawing);
  const bytes = data instanceof Blob ? await data.arrayBuffer() : data;
  if (drawing.mimeType === 'application/dxf')
    return { dxf: new TextDecoder().decode(bytes), pdf: null, imageUrl: '', release: () => {} };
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
  const projectId = project?.id ?? '';
  const drawingId = drawing?.id ?? '';
  const mimeType = drawing?.mimeType ?? '';
  const uploadedAt = drawing?.uploadedAt ?? '';
  const fileSizeBytes = drawing?.fileSizeBytes ?? 0;

  useEffect(() => {
    setResource(null);
    setError('');
    setLoading(false);
    if (!projectId || !drawingId) return;
    let active = true;
    let loaded: DrawingResource | null = null;
    setLoading(true);
    void drawingResource(projectId, { id: drawingId, mimeType, uploadedAt, fileSizeBytes }, store)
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
  }, [projectId, drawingId, mimeType, uploadedAt, fileSizeBytes, store]);
  return {
    dxf: resource?.dxf,
    pdf: resource?.pdf ?? null,
    imageUrl: resource?.imageUrl ?? '',
    error,
    setError,
    loading,
  };
}
