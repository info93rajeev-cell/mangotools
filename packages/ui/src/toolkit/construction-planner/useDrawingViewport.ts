import type { JSX } from 'preact';
import { type Dispatch, type StateUpdater, useEffect, useRef } from 'preact/hooks';
import { clampDrawingZoom, DRAWING_BASE_WIDTH, fitDrawingZoom } from './drawingViewGeometry.ts';

export function useDrawingViewport(
  zoom: number,
  setZoom: Dispatch<StateUpdater<number>>,
  drawingId?: string,
  disabledPan = false,
) {
  const ref = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  useEffect(() => {
    const viewport = ref.current;
    if (!viewport) return;
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      setZoom((value) => clampDrawingZoom(value * (event.deltaY < 0 ? 1.1 : 1 / 1.1)));
    };
    viewport.addEventListener('wheel', wheel, { passive: false });
    return () => viewport.removeEventListener('wheel', wheel);
  }, [drawingId, setZoom]);
  const fit = (mode: 'width' | 'page') => {
    const viewport = ref.current;
    const content = viewport?.querySelector('canvas,img');
    if (
      !viewport ||
      !(content instanceof HTMLElement) ||
      !content.clientWidth ||
      !content.clientHeight
    )
      return;
    setZoom(
      fitDrawingZoom(
        viewport.clientWidth,
        viewport.clientHeight,
        content.clientWidth / zoom,
        content.clientHeight / zoom,
        mode,
      ),
    );
  };
  // A phone opens the sheet at full width. The width at zoom 1 is known before the PDF loads,
  // so this never moves a zoom that the person has already chosen.
  useEffect(() => {
    const viewport = ref.current;
    if (!drawingId || !viewport?.clientWidth || !window.matchMedia('(max-width: 639px)').matches)
      return;
    setZoom(clampDrawingZoom(viewport.clientWidth / DRAWING_BASE_WIDTH));
  }, [drawingId, setZoom]);
  return {
    ref,
    fit,
    onPointerDown: (event: JSX.TargetedPointerEvent<HTMLElement>) => {
      if (disabledPan || event.button !== 0 || event.pointerType !== 'mouse') return;
      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);
      drag.current = {
        x: event.clientX,
        y: event.clientY,
        left: target.scrollLeft,
        top: target.scrollTop,
      };
      event.preventDefault();
    },
    onPointerMove: (event: JSX.TargetedPointerEvent<HTMLElement>) => {
      if (!drag.current) return;
      event.currentTarget.scrollLeft = drag.current.left + drag.current.x - event.clientX;
      event.currentTarget.scrollTop = drag.current.top + drag.current.y - event.clientY;
    },
    onPointerUp: () => {
      drag.current = null;
    },
    onLostPointerCapture: () => {
      drag.current = null;
    },
  };
}
