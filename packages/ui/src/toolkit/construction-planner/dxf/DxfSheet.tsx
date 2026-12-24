import { useRef } from 'preact/hooks';
import type { Drawing, Fields, Item } from './data.ts';
import css from './dxf.module.css';

function path(e: Item) {
  const [c] = e.points,
    r = Number(e.radius);
  const start = Number(e.start),
    end = Number(e.end);
  const pt = (a: number) =>
    [
      Number(c.x) + r * Math.cos((Math.PI * a) / 180),
      -Number(c.y) - r * Math.sin((Math.PI * a) / 180),
    ].join(',');
  const large = (((end - start) % 360) + 360) % 360 > 180 ? 1 : 0;
  return `M${pt(start)} A${[r, r, 0, large, 0, pt(end)].join(' ')}`;
}
function shape(e: Item, i: number, size: number) {
  const p = e.points[0];
  if (e.kind === 'INSERT') return null;
  if (e.text)
    return (
      <text
        key={i}
        x={p.x}
        y={-Number(p.y)}
        stroke="none"
        fill="currentColor"
        font-size={size}
        text-anchor="middle"
      >
        {e.text}
      </text>
    );
  if (e.kind === 'ARC') return <path key={i} d={path(e)} />;
  if (e.kind === 'CIRCLE') return <circle key={i} cx={p.x} cy={-Number(p.y)} r={e.radius} />;
  const points = e.points.map((p) => [p.x, -Number(p.y)].join(',')).join(' ');
  return e.closed ? <polygon key={i} points={points} /> : <polyline key={i} points={points} />;
}
function coords(el: SVGSVGElement, event: PointerEvent) {
  const m = el.getScreenCTM();
  if (!m) return;
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: -p.y };
}
type Position = { x: number; y: number };
function selection(a: Position, b: Position) {
  return {
    left: String(Number(Math.min(a.x, b.x).toFixed(6))),
    right: String(Number(Math.max(a.x, b.x).toFixed(6))),
    bottom: String(Number(Math.min(a.y, b.y).toFixed(6))),
    top: String(Number(Math.max(a.y, b.y).toFixed(6))),
  };
}
interface Props {
  drawing: Drawing;
  hidden: string[];
  f: Fields;
  change: (v: Fields) => void;
  title: string;
  /** Touch draws a box only in this mode. A mouse can always draw. */
  boxMode: boolean;
  onDone: () => void;
}
export function DxfSheet({ drawing, hidden, f, change, title, boxMode, onDone }: Props) {
  const first = useRef<Position | undefined>(undefined);
  const { min, max } = drawing.extents ?? { min: { x: 0, y: 0 }, max: { x: 1, y: 1 } };
  const w = Number(max.x) - Number(min.x),
    h = Number(max.y) - Number(min.y);
  if (w <= 0 || h <= 0) return null;
  const size = Math.max(w, h);
  const move = (el: SVGSVGElement, e: PointerEvent) => {
    const a = first.current,
      b = coords(el, e);
    if (!a || !b || Math.abs(a.x - b.x) < size / 500 || Math.abs(a.y - b.y) < size / 500) return;
    change(selection(a, b));
  };
  return (
    <svg
      role="img"
      aria-label={title}
      viewBox={[Number(min.x), -Number(max.y), w, h].join(' ')}
      class={`${css.sheet} ${boxMode ? css.drawing : ''}`}
      fill="none"
      stroke="currentColor"
      stroke-width={size / 1100}
      onPointerDown={(e) => {
        if (e.pointerType !== 'mouse' && !boxMode) return;
        first.current = coords(e.currentTarget, e);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => move(e.currentTarget, e)}
      onPointerUp={(e) => {
        move(e.currentTarget, e);
        if (first.current) onDone();
        first.current = undefined;
      }}
      onPointerCancel={() => {
        first.current = undefined;
      }}
    >
      <title>{title}</title>
      {drawing.entities.map((e, i) => (hidden.includes(e.layer) ? null : shape(e, i, size / 115)))}
      <rect
        x={Number(f.left)}
        y={-Number(f.top)}
        width={Math.max(0, Number(f.right) - Number(f.left))}
        height={Math.max(0, Number(f.top) - Number(f.bottom))}
        fill="var(--color-primary)"
        fill-opacity="0.1"
        stroke="var(--color-primary)"
        stroke-width={size / 350}
      />
    </svg>
  );
}
