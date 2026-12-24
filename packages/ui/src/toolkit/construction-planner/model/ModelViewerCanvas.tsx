import type { BuildPart, BuildRoom, BuildTrade, PartFault } from '@mangotools/runtime';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { homeView, houseBounds, levelBase } from './modelBounds.ts';
import { buildSceneBuffers, type SceneView, type Vec3 } from './modelGeometry.ts';
import css from './modelProgress.module.css';
import { type ModelZone, modelText, modelStrings as ms } from './modelStrings.ts';
import { buildCameraFrame, type CameraFrame, projectPoint } from './modelWebgl.ts';
import { partFaultStrings as fs } from './partFaultStrings.ts';
import { hasOpenFault } from './partFaults.ts';
import { getPartDisplayName, partMark } from './partLabels.ts';
import { useCanvasInteractions, useWebglLifecycle } from './useModelCanvas.ts';

interface ModelViewerCanvasProps {
  parts: BuildPart[];
  allParts: BuildPart[];
  rooms: BuildRoom[];
  faults?: readonly PartFault[];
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
      ['#8a5a2b', modelText(ms.legendSoil, lang)],
      ['#12a594', modelText(ms.legendVent, lang)],
      ['#7c5cd6', modelText(ms.legendRain, lang)],
      ['#0b3f9c', modelText(ms.legendTank, lang)],
    ];
  }
  return [
    ['#b5532f', modelText(ms.legendBrick, lang)],
    ['#a9adb0', modelText(ms.legendPlaster, lang)],
    ['#f3e3bd', modelText(ms.legendPaint, lang)],
    ['#7a4522', modelText(ms.legendDoor, lang)],
  ];
}

type ViewerLabelPos = { text: string; left: number; top: number; hasFault?: boolean } | null;

function ViewerOverlays(props: {
  labelPos: ViewerLabelPos;
  statusLook: boolean;
  trade: '' | BuildTrade;
  lang: SiteLanguage;
  onToggleLook: () => void;
  onZoom: (factor: number) => void;
  onHome: () => void;
}) {
  const { labelPos, statusLook, trade, lang, onToggleLook, onZoom, onHome } = props;
  return (
    <>
      {labelPos && (
        <div
          class={css.floatingLabel}
          style={{
            left: `${labelPos.left}px`,
            top: `${labelPos.top}px`,
            ...(labelPos.hasFault ? { background: '#b3261e' } : {}),
          }}
        >
          {labelPos.hasFault ? `⚠ ${labelPos.text} · ${fs.badgeLabel[lang]}` : labelPos.text}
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
        <button type="button" class={`${css.zoomBtn} ${css.lookBtn}`} onClick={onHome}>
          {modelText(ms.viewWhole, lang)}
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
  /** Words beside the chosen part. */
  labelFor: (part: BuildPart) => string;
  canvasRef: preact.RefObject<HTMLCanvasElement>;
  ctrlRef: preact.RefObject<{
    draw: (b: ReturnType<typeof buildSceneBuffers>, f: CameraFrame, w: number, h: number) => void;
  } | null>;
  frameRef: preact.RefObject<CameraFrame | null>;
  camRef: preact.RefObject<{ yaw: number; pitch: number; dist: number; mid: Vec3 }>;
  parts: BuildPart[];
  faults?: readonly PartFault[];
  view: Omit<SceneView, 'yaw'>;
  trade: '' | BuildTrade;
  selectedId: string;
  statusLook: boolean;
  renderTick: number;
  setLabelPos: (
    pos: { text: string; left: number; top: number; hasFault?: boolean } | null,
  ) => void;
  snapshotRef?: preact.RefObject<(() => string | null) | null>;
}) {
  const {
    labelFor,
    canvasRef,
    ctrlRef,
    frameRef,
    camRef,
    parts,
    faults,
    view,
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
      buildSceneBuffers({ ...view, parts, trade, selectedId, statusLook, dark, yaw: cam.yaw }),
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
        text: labelFor(sel),
        left: Math.max(48, Math.min(w - 48, lx)),
        top: Math.max(32, Math.min(h - 10, ly)),
        hasFault: hasOpenFault(faults, sel.id),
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
  }, [parts, faults, view, trade, selectedId, statusLook, renderTick]);
}

function useHouseView(props: ModelViewerCanvasProps, scheduleDraw: () => void) {
  const { allParts, rooms, zone, roomId } = props;
  const view = useMemo(() => {
    const level = rooms.find((room) => room.id === roomId)?.level ?? (Number(zone) || 0);
    return { zone, roomId, house: houseBounds(allParts), floorZ: levelBase(allParts, level) };
  }, [allParts, rooms, zone, roomId]);
  const camRef = useRef({ yaw: -0.62, ...homeView(allParts, rooms, zone, roomId) });
  const goHome = () => {
    camRef.current = { ...camRef.current, ...homeView(allParts, rooms, zone, roomId) };
    scheduleDraw();
  };
  // A new floor or room moves the view. Recording a step must not.
  useEffect(goHome, [zone, roomId, rooms, allParts.length]);
  return { view, camRef, goHome };
}

export function ModelViewerCanvas(props: ModelViewerCanvasProps) {
  const { parts, trade, selectedId, statusLook, lang } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<CameraFrame | null>(null);
  const [labelPos, setLabelPos] = useState<ViewerLabelPos>(null);
  const [renderTick, setRenderTick] = useState(0);
  const scheduleDraw = () => setRenderTick((t) => t + 1);
  const { view, camRef, goHome } = useHouseView(props, scheduleDraw);
  const ctrlRef = useWebglLifecycle(canvasRef, props.onWebglUnavailable, scheduleDraw);
  useRenderLoop({
    labelFor: (part) => partMark(part) || getPartDisplayName(part, props.rooms, lang),
    canvasRef,
    ctrlRef,
    frameRef,
    camRef,
    parts,
    faults: props.faults,
    view,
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
    view,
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
          // The plain wheel scrolls the page. With Ctrl, or a trackpad pinch, it zooms.
          if (!e.ctrlKey) return;
          e.preventDefault();
          input.zoomBy(Math.exp(e.deltaY * 0.004));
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
        onHome={goHome}
      />
    </div>
  );
}
