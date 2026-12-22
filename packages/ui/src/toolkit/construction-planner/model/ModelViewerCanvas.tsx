import type { BuildPart, BuildTrade } from '@mangotools/runtime';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { buildSceneBuffers, type Vec3 } from './modelGeometry.ts';
import css from './modelProgress.module.css';
import { type ModelZone, modelText, modelStrings as ms } from './modelStrings.ts';
import { buildCameraFrame, type CameraFrame, projectPoint } from './modelWebgl.ts';
import { useCanvasInteractions, useWebglLifecycle } from './useModelCanvas.ts';

interface ModelViewerCanvasProps {
  parts: BuildPart[];
  zone: ModelZone;
  roomId: string;
  trade: '' | BuildTrade;
  selectedId: string;
  statusLook: boolean;
  lang: SiteLanguage;
  onSelectPart: (id: string) => void;
  onToggleLook: () => void;
  onWebglUnavailable: () => void;
  snapshotRef?: preact.RefObject<(() => string | null) | null>;
}

const FH = 3450;
const X = [0, 3500, 7500] as const;
const Y = [0, 4000, 8500] as const;

function homeCamera(zone: ModelZone, roomId: string): { mid: Vec3; dist: number; pitch: number } {
  const height = zone === 'all' ? 3000 : zone === '-1' ? -600 : Number(zone) * FH + 700;
  const roomIdx = roomId.startsWith('r') ? Number(roomId.slice(1)) : Number.NaN;
  const hasRoom = Number.isInteger(roomIdx) && roomIdx >= 0 && roomIdx < 4;
  const mid: Vec3 = hasRoom
    ? [
        (X[roomIdx % 2] + X[(roomIdx % 2) + 1]) / 2,
        (Y[roomIdx >> 1] + Y[(roomIdx >> 1) + 1]) / 2,
        height,
      ]
    : [3750, 4250, height];
  return {
    mid,
    dist: hasRoom ? 9800 : zone === 'all' ? 23000 : 16500,
    pitch: zone === 'all' ? 0.38 : 0.78,
  };
}

function legendItems(statusLook: boolean, trade: '' | BuildTrade, lang: SiteLanguage) {
  if (statusLook) {
    return [
      ['#19a35b', modelText(ms.legendDone, lang)],
      ['#ffb400', modelText(ms.legendRunning, lang)],
      ['#8fa0be', modelText(ms.legendPending, lang)],
    ];
  }
  if (trade === 'electrical') {
    return [
      ['#ff8a00', modelText(ms.legendLight, lang)],
      ['#e5342b', modelText(ms.legendSocket, lang)],
      ['#c026d3', modelText(ms.legendAc, lang)],
    ];
  }
  if (trade === 'plumbing') {
    return [
      ['#1f7ae0', modelText(ms.legendCold, lang)],
      ['#e5342b', modelText(ms.legendHot, lang)],
      ['#6b7a99', modelText(ms.legendWaste, lang)],
    ];
  }
  return [
    ['#b5532f', modelText(ms.legendBrick, lang)],
    ['#a9adb0', modelText(ms.legendPlaster, lang)],
    ['#f3e3bd', modelText(ms.legendPaint, lang)],
    ['#7a4522', modelText(ms.legendDoor, lang)],
  ];
}

function ViewerOverlays(props: {
  labelPos: { text: string; left: number; top: number } | null;
  statusLook: boolean;
  trade: '' | BuildTrade;
  lang: SiteLanguage;
  onToggleLook: () => void;
  onZoom: (factor: number) => void;
}) {
  const { labelPos, statusLook, trade, lang, onToggleLook, onZoom } = props;
  return (
    <>
      {labelPos && (
        <div
          class={css.floatingLabel}
          style={{ left: `${labelPos.left}px`, top: `${labelPos.top}px` }}
        >
          {labelPos.text}
        </div>
      )}
      <p class={css.legend}>
        {legendItems(statusLook, trade, lang).map(([color, text]) => (
          <span key={text}>
            <i class={css.swatch} style={{ background: color }} />
            {text}
          </span>
        ))}
      </p>
      <div class={css.zoomControls}>
        <button type="button" class={`${css.zoomBtn} ${css.lookBtn}`} onClick={onToggleLook}>
          {statusLook ? modelText(ms.lookReal, lang) : modelText(ms.lookStatus, lang)}
        </button>
        <button
          type="button"
          class={css.zoomBtn}
          aria-label={modelText(ms.zoomIn, lang)}
          onClick={() => onZoom(0.8)}
        >
          +
        </button>
        <button
          type="button"
          class={css.zoomBtn}
          aria-label={modelText(ms.zoomOut, lang)}
          onClick={() => onZoom(1.25)}
        >
          −
        </button>
      </div>
    </>
  );
}

function captureCanvasJpeg(canvas: HTMLCanvasElement, dark: boolean): string | null {
  try {
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = dark ? '#101d35' : '#dfeafc';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out.toDataURL('image/jpeg', 0.85);
  } catch {
    return null;
  }
}

function useRenderLoop(opts: {
  canvasRef: preact.RefObject<HTMLCanvasElement>;
  ctrlRef: preact.RefObject<{
    draw: (b: ReturnType<typeof buildSceneBuffers>, f: CameraFrame, w: number, h: number) => void;
  } | null>;
  frameRef: preact.RefObject<CameraFrame | null>;
  camRef: preact.RefObject<{ yaw: number; pitch: number; dist: number; mid: Vec3 }>;
  parts: BuildPart[];
  zone: ModelZone;
  trade: '' | BuildTrade;
  selectedId: string;
  statusLook: boolean;
  renderTick: number;
  setLabelPos: (pos: { text: string; left: number; top: number } | null) => void;
  snapshotRef?: preact.RefObject<(() => string | null) | null>;
}) {
  const {
    canvasRef,
    ctrlRef,
    frameRef,
    camRef,
    parts,
    zone,
    trade,
    selectedId,
    statusLook,
    renderTick,
    setLabelPos,
    snapshotRef,
  } = opts;
  const drawNow = (capture: boolean): string | null => {
    const canvas = canvasRef.current;
    const ctrl = ctrlRef.current;
    const cam = camRef.current;
    if (!canvas || !ctrl || !cam) return null;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const dark = document.documentElement.dataset.theme === 'dark';
    const frame = buildCameraFrame(cam, w, h);
    frameRef.current = frame;
    ctrl.draw(
      buildSceneBuffers({ parts, zone, trade, selectedId, statusLook, dark, yaw: cam.yaw }),
      frame,
      w,
      h,
    );
    const sel = parts.find((p) => p.id === selectedId);
    const b = sel?.boxes[0];
    if (!b || !sel) setLabelPos(null);
    else {
      const [lx, ly] = projectPoint(frame.mv, [b.x + b.dx / 2, b.y + b.dy / 2, b.z + b.dz], w, h);
      setLabelPos({
        text: sel.mark,
        left: Math.max(48, Math.min(w - 48, lx)),
        top: Math.max(32, Math.min(h - 10, ly)),
      });
    }
    return capture ? captureCanvasJpeg(canvas, dark) : null;
  };
  useEffect(() => {
    if (!snapshotRef) return;
    snapshotRef.current = () => drawNow(true);
    return () => {
      snapshotRef.current = null;
    };
  });
  useEffect(() => {
    const raf = requestAnimationFrame(() => drawNow(false));
    return () => cancelAnimationFrame(raf);
  }, [parts, zone, trade, selectedId, statusLook, renderTick]);
}

export function ModelViewerCanvas(props: ModelViewerCanvasProps) {
  const { parts, zone, roomId, trade, selectedId, statusLook, lang } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<CameraFrame | null>(null);
  const camRef = useRef({ yaw: -0.62, pitch: 0.72, dist: 16500, mid: [3750, 4250, 1000] as Vec3 });
  const [labelPos, setLabelPos] = useState<{ text: string; left: number; top: number } | null>(
    null,
  );
  const [renderTick, setRenderTick] = useState(0);
  const scheduleDraw = () => setRenderTick((t) => t + 1);
  const ctrlRef = useWebglLifecycle(canvasRef, props.onWebglUnavailable, scheduleDraw);
  useEffect(() => {
    camRef.current = { ...camRef.current, ...homeCamera(zone, roomId) };
    scheduleDraw();
  }, [zone, roomId]);
  useRenderLoop({
    canvasRef,
    ctrlRef,
    frameRef,
    camRef,
    parts,
    zone,
    trade,
    selectedId,
    statusLook,
    renderTick,
    setLabelPos,
    snapshotRef: props.snapshotRef,
  });
  const input = useCanvasInteractions({
    canvasRef,
    camRef,
    frameRef,
    parts,
    zone,
    trade,
    selectedId,
    onSelectPart: props.onSelectPart,
    scheduleDraw,
  });
  return (
    <div class={css.stage}>
      <canvas
        ref={canvasRef}
        class={css.canvas}
        tabIndex={0}
        aria-label={modelText(ms.canvasLabel, lang)}
        onPointerDown={input.onPointerDown}
        onPointerMove={input.onPointerMove}
        onPointerUp={input.onPointerUp}
        onPointerCancel={(e) => input.clearPointer(e.pointerId)}
        onWheel={(e) => {
          e.preventDefault();
          input.zoomBy(Math.exp(e.deltaY * 0.0012));
        }}
        onKeyDown={input.onKeyDown}
      />
      <ViewerOverlays
        labelPos={labelPos}
        statusLook={statusLook}
        trade={trade}
        lang={lang}
        onToggleLook={props.onToggleLook}
        onZoom={input.zoomBy}
      />
    </div>
  );
}
