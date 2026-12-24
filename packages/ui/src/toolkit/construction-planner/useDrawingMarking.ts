import type { DrawingMark } from '@mangotools/runtime';
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { normalizeBox } from './drawingLinkHelpers.ts';

export type FractionalBox = Pick<DrawingMark, 'x' | 'y' | 'width' | 'height'>;

interface DragStartState {
  x: number;
  y: number;
  px: number;
  py: number;
}

export function useDrawingMarking(markingMode: boolean, onCommitBox: (box: FractionalBox) => void) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<DragStartState | null>(null);
  const [firstCorner, setFirstCorner] = useState<{ x: number; y: number } | null>(null);
  const [draftBox, setDraftBox] = useState<FractionalBox | null>(null);

  useEffect(() => {
    if (!markingMode) {
      dragStart.current = null;
      setFirstCorner(null);
      setDraftBox(null);
    }
  }, [markingMode]);

  const toFraction = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.5 };
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    };
  };

  return {
    stageRef,
    firstCorner,
    draftBox,
    cancel: () => {
      dragStart.current = null;
      setFirstCorner(null);
      setDraftBox(null);
    },
    onStagePointerDown: (event: JSX.TargetedPointerEvent<HTMLDivElement>) => {
      if (!markingMode || event.button > 0) return;
      event.preventDefault();
      event.stopPropagation();
      const pt = toFraction(event.clientX, event.clientY);
      dragStart.current = { ...pt, px: event.clientX, py: event.clientY };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic test events may omit active pointer ids.
      }
    },
    onStagePointerMove: (event: JSX.TargetedPointerEvent<HTMLDivElement>) => {
      if (!markingMode || !dragStart.current) return;
      const moved = Math.hypot(
        event.clientX - dragStart.current.px,
        event.clientY - dragStart.current.py,
      );
      if (moved < 10) return;
      setFirstCorner(null);
      setDraftBox(normalizeBox(dragStart.current, toFraction(event.clientX, event.clientY)));
    },
    onStagePointerUp: (event: JSX.TargetedPointerEvent<HTMLDivElement>) => {
      const start = dragStart.current;
      dragStart.current = null;
      if (!markingMode || !start) return;
      event.stopPropagation();
      const end = toFraction(event.clientX, event.clientY);
      const moved = Math.hypot(event.clientX - start.px, event.clientY - start.py);
      if (moved >= 12) {
        setDraftBox(null);
        setFirstCorner(null);
        onCommitBox(normalizeBox(start, end));
        return;
      }
      if (!firstCorner) {
        setFirstCorner(end);
        return;
      }
      const box = normalizeBox(firstCorner, end);
      setFirstCorner(null);
      setDraftBox(null);
      onCommitBox(box);
    },
  };
}
