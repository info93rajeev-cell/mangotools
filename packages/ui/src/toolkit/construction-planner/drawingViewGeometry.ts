/** Width in CSS pixels of every sheet at zoom 1. */
export const DRAWING_BASE_WIDTH = 850;

export function clampDrawingZoom(value: number): number {
  return Math.min(5, Math.max(0.1, value));
}
export function fitDrawingZoom(
  width: number,
  height: number,
  baseWidth: number,
  baseHeight: number,
  mode: 'width' | 'page',
): number {
  return clampDrawingZoom(Math.min(width / baseWidth, mode === 'page' ? height / baseHeight : 5));
}
export function rasterDrawingZoom(width: number, height: number, zoom: number): number {
  return Math.min(zoom, Math.sqrt(15900000 / (width * height)), 12000 / height);
}
