export const COLUMNS = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [i, j] as const));

/** A small framing plan with a 3 x 3 grid. */
export function PlanSheet({ x, y }: { x: number; y: number }) {
  return (
    <>
      <rect x={x} y={y} width={170} height={150} rx={4} fill="#fff" stroke="#8391a7" />
      {[0, 1, 2].map((i) => (
        <g key={i} stroke="#64748b" stroke-width={0.8} stroke-dasharray="5 3">
          <line x1={x + 34 + i * 50} y1={y + 14} x2={x + 34 + i * 50} y2={y + 138} />
          <line x1={x + 16} y1={y + 28 + i * 48} x2={x + 154} y2={y + 28 + i * 48} />
        </g>
      ))}
      {COLUMNS.map(([i, j]) => (
        <rect
          key={`${i}-${j}`}
          x={x + 30 + i * 50}
          y={y + 23 + j * 48}
          width={8}
          height={10}
          fill="#475569"
        />
      ))}
    </>
  );
}
