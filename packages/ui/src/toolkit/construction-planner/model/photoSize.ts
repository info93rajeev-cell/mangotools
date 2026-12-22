export function targetSize(w: number, h: number) {
  const scale = Math.min(1, 1600 / Math.max(w, h));
  return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
}
