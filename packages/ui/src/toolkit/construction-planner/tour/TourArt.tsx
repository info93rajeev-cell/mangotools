/** Building blocks of the guide film. Drawings are 400 x 250 units and use no pictures. */
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { type BiText, pickText, type SiteLanguage } from '../site/siteStrings.ts';
import css from './tour.module.css';
import { SCENE_MS } from './tourState.ts';

export const INK = '#0b1736';
export const BLUE = '#1665f5';
export const GREEN = '#15803d';
export const AMBER = '#ffb000';
export const LINE = '#c9d4e8';

type Motion = 'pop' | 'fade' | 'growX' | 'growY' | 'draw' | 'shake' | 'out' | 'drop';

/** Plays its content at a given second of the scene. */
export function At({
  s,
  how = 'pop',
  children,
}: {
  s: number;
  how?: Motion;
  children: ComponentChildren;
}) {
  return (
    <g class={css[how]} style={{ animationDelay: `${s}s` }}>
      {children}
    </g>
  );
}

export function Label(props: {
  x: number;
  y: number;
  text: BiText | string;
  lang: SiteLanguage;
  size?: number;
  color?: string;
  bold?: boolean;
  middle?: boolean;
}) {
  const { x, y, text, lang, size = 11, color = INK, bold, middle } = props;
  return (
    <text
      x={x}
      y={y}
      font-size={size}
      fill={color}
      font-weight={bold ? 700 : 500}
      text-anchor={middle ? 'middle' : 'start'}
    >
      {typeof text === 'string' ? text : pickText(text, lang)}
    </text>
  );
}

export function Pill(props: {
  x: number;
  y: number;
  w: number;
  text: BiText | string;
  lang: SiteLanguage;
  fill?: string;
  color?: string;
}) {
  const { x, y, w, text, lang, fill = BLUE, color = '#fff' } = props;
  return (
    <>
      <rect x={x} y={y} width={w} height={22} rx={7} fill={fill} />
      <Label
        x={x + w / 2}
        y={y + 15}
        text={text}
        lang={lang}
        color={color}
        size={10.5}
        bold
        middle
      />
    </>
  );
}

export function Card({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={9} fill="#fff" stroke={LINE} />;
}

export function Tick({ x, y }: { x: number; y: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={8} fill={GREEN} />
      <path d={`M${x - 4} ${y} l3 3 l5 -6`} fill="none" stroke="#fff" stroke-width={2} />
    </>
  );
}

/** The app window with its real tabs, so people learn where to press. */
export function Screen({
  tabs,
  active,
  lang,
  children,
}: {
  tabs: readonly BiText[];
  active: number;
  lang: SiteLanguage;
  children: ComponentChildren;
}) {
  const w = 372 / tabs.length;
  return (
    <>
      <rect width={400} height={250} fill="#dfeafc" />
      <rect x={10} y={10} width={380} height={230} rx={12} fill="#f4f7fb" stroke={LINE} />
      {tabs.map((tab, i) => (
        <g key={tab.en}>
          <rect
            x={14 + i * w + 1.5}
            y={15}
            width={w - 3}
            height={24}
            rx={6}
            fill={i === active ? BLUE : '#fff'}
            stroke={i === active ? BLUE : LINE}
          />
          <Label
            x={14 + i * w + w / 2}
            y={31}
            text={tab}
            lang={lang}
            size={tabs.length > 6 ? 9.5 : 10.5}
            color={i === active ? '#fff' : '#475569'}
            bold={i === active}
            middle
          />
        </g>
      ))}
      {children}
    </>
  );
}

type Point = readonly [x: number, y: number, second: number];

/** A finger that travels between points and presses at each one. */
export function Finger({ path }: { path: readonly Point[] }) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el?.animate) return;
    const total = SCENE_MS / 1000;
    const place = ([x, y]: Point, scale = 1) => `translate(${x}px, ${y}px) scale(${scale})`;
    const frames: Keyframe[] = [{ transform: 'translate(330px, 235px)', opacity: 0, offset: 0 }];
    for (const point of path) {
      const at = point[2] / total;
      frames.push({ transform: place(point), opacity: 1, offset: at });
      frames.push({ transform: place(point, 0.72), opacity: 1, offset: at + 0.02 });
      frames.push({ transform: place(point), opacity: 1, offset: at + 0.04 });
      frames.push({ transform: place(point), opacity: 1, offset: at + 0.07 });
    }
    const last = path[path.length - 1];
    frames.push({
      transform: place(last),
      opacity: 0,
      offset: Math.min(1, last[2] / total + 0.12),
    });
    const run = el.animate(frames, { duration: SCENE_MS, fill: 'both', easing: 'ease-in-out' });
    return () => run.cancel();
  }, []);
  return (
    <g ref={ref} style={{ opacity: 0, transformBox: 'view-box', transformOrigin: '0 0' }}>
      <circle r={13} fill={AMBER} opacity={0.35} />
      <circle r={6.5} fill={AMBER} stroke="#fff" stroke-width={2} />
    </g>
  );
}

const iso = (x: number, y: number, z: number, at: readonly [number, number]) =>
  `${(at[0] + (x - y) * 0.866).toFixed(1)},${(at[1] + (x + y) * 0.42 - z).toFixed(1)}`;

/** One upright wall seen from the corner. */
export function Wall(props: {
  from: readonly [number, number];
  to: readonly [number, number];
  h: number;
  at: readonly [number, number];
  fill: string;
  stroke?: string;
  z?: number;
}) {
  const { from, to, h, at, fill, stroke = INK, z = 0 } = props;
  const points = [
    iso(from[0], from[1], z, at),
    iso(to[0], to[1], z, at),
    iso(to[0], to[1], z + h, at),
    iso(from[0], from[1], z + h, at),
  ].join(' ');
  return <polygon points={points} fill={fill} stroke={stroke} stroke-width={0.9} />;
}

export function Flat(props: {
  x: number;
  y: number;
  dx: number;
  dy: number;
  z?: number;
  at: readonly [number, number];
  fill: string;
}) {
  const { x, y, dx, dy, z = 0, at, fill } = props;
  const points = [
    iso(x, y, z, at),
    iso(x + dx, y, z, at),
    iso(x + dx, y + dy, z, at),
    iso(x, y + dy, z, at),
  ].join(' ');
  return <polygon points={points} fill={fill} stroke={INK} stroke-width={0.7} />;
}
