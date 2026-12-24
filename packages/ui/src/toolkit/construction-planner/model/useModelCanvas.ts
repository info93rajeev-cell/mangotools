import type { BuildPart, BuildTrade } from '@mangotools/runtime';
import { useEffect, useRef } from 'preact/hooks';
import { pickPartAtRay, type SceneView, type Vec3 } from './modelGeometry.ts';
import {
  type CameraFrame,
  createWebglController,
  rayFromScreen,
  type WebglSceneController,
} from './modelWebgl.ts';

export function useWebglLifecycle(
  canvasRef: preact.RefObject<HTMLCanvasElement>,
  onWebglUnavailable: () => void,
  scheduleDraw: () => void,
) {
  const ctrlRef = useRef<WebglSceneController | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctrl = createWebglController(canvas);
    if (!ctrl) {
      onWebglUnavailable();
      return;
    }
    ctrlRef.current = ctrl;
    const ro = new ResizeObserver(scheduleDraw);
    ro.observe(canvas);
    const mo = new MutationObserver(scheduleDraw);
    mo.observe(document.documentElement, { attributes: true });
    scheduleDraw();
    return () => {
      ro.disconnect();
      mo.disconnect();
      ctrl.dispose();
      ctrlRef.current = null;
    };
  }, []);
  return ctrlRef;
}

function createKeyHandler(
  camRef: preact.RefObject<{ yaw: number; pitch: number; dist: number; mid: Vec3 }>,
  scheduleDraw: () => void,
) {
  return (e: KeyboardEvent) => {
    const cam = camRef.current;
    const delta = {
      ArrowLeft: [0.1, 0],
      ArrowRight: [-0.1, 0],
      ArrowUp: [0, 0.1],
      ArrowDown: [0, -0.1],
    }[e.key];
    if (!delta || !cam) return;
    e.preventDefault();
    cam.yaw += delta[0];
    cam.pitch = Math.max(0.08, Math.min(1.5, cam.pitch + delta[1]));
    scheduleDraw();
  };
}

export function useCanvasInteractions(props: {
  canvasRef: preact.RefObject<HTMLCanvasElement>;
  camRef: preact.RefObject<{ yaw: number; pitch: number; dist: number; mid: Vec3 }>;
  frameRef: preact.RefObject<CameraFrame | null>;
  parts: BuildPart[];
  view: Omit<SceneView, 'yaw'>;
  trade: '' | BuildTrade;
  selectedId: string;
  onSelectPart: (id: string) => void;
  scheduleDraw: () => void;
}) {
  const pointersRef = useRef<Map<number, [number, number]>>(new Map());
  const dragRef = useRef({ moved: 0, pinchGap: 0 });
  const turn = (dx: number, dy: number) => {
    const cam = props.camRef.current;
    if (!cam) return;
    cam.yaw -= dx * 0.008;
    cam.pitch = Math.max(0.08, Math.min(1.5, cam.pitch + dy * 0.008));
    props.scheduleDraw();
  };
  const zoomBy = (factor: number) => {
    const cam = props.camRef.current;
    if (!cam) return;
    cam.dist = Math.min(70000, Math.max(1500, cam.dist * factor));
    props.scheduleDraw();
  };
  const onPointerDown = (e: PointerEvent) => {
    props.canvasRef.current?.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, [e.offsetX, e.offsetY]);
    dragRef.current = { moved: pointersRef.current.size > 1 ? 99 : 0, pinchGap: 0 };
  };
  const onPointerMove = (e: PointerEvent) => {
    const prev = pointersRef.current.get(e.pointerId);
    if (!prev) return;
    const dx = e.offsetX - prev[0];
    const dy = e.offsetY - prev[1];
    pointersRef.current.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pointersRef.current.size > 1) {
      const [a, b] = [...pointersRef.current.values()];
      const gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (dragRef.current.pinchGap > 0) zoomBy(dragRef.current.pinchGap / gap);
      dragRef.current.pinchGap = gap;
      // One finger up or down scrolls the page, so two fingers tilt the house.
      turn(0, dy / 2);
      return;
    }
    dragRef.current.moved += Math.abs(dx) + Math.abs(dy);
    if (dragRef.current.moved >= 5) turn(dx, dy);
  };
  const onPointerUp = (e: PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    const frame = props.frameRef.current;
    const canvas = props.canvasRef.current;
    const cam = props.camRef.current;
    if (dragRef.current.moved >= 5 || !frame || !canvas || !cam) return;
    const dir = rayFromScreen(frame, e.offsetX, e.offsetY, canvas.clientWidth, canvas.clientHeight);
    const hit = pickPartAtRay({
      ...props.view,
      parts: props.parts,
      trade: props.trade,
      selectedId: props.selectedId,
      yaw: cam.yaw,
      eye: frame.eye,
      dir,
    });
    if (hit) props.onSelectPart(hit.id);
  };
  return {
    zoomBy,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onKeyDown: createKeyHandler(props.camRef, props.scheduleDraw),
    clearPointer: (id: number) => pointersRef.current.delete(id),
  };
}
